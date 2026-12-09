import nodemailer from 'nodemailer';
import { WelcomeEmailRole, buildWelcomeEmail } from './welcomeTemplate';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Lightweight sliding-window rate limiter to prevent abuse as an email relay
const IP_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_IP = 8;
const EMAIL_COOLDOWN_MS = 10 * 60 * 1000;

const ipBuckets = new Map<string, number[]>();
const recentRecipientSends = new Map<string, number>();

export interface SendWelcomeEmailInput {
  email: unknown;
  name?: unknown;
  role?: unknown;
  allowResend?: boolean;
}

export interface SendWelcomeEmailResult {
  status: number;
  body: {
    sent: boolean;
    configured: boolean;
    provider?: 'resend' | 'smtp';
    message: string;
  };
}

function cleanEnv(raw: string | undefined): string {
  if (!raw) return '';
  let val = raw.replace(/[\r\n]/g, '').trim();
  // Strip accidental surrounding quotes pasted into hosting dashboards
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function normalizeEmail(raw: string): string {
  return raw.replace(/[\r\n]/g, '').trim().toLowerCase();
}

function checkRateLimit(clientIp: string, email: string, allowResend: boolean): string | null {
  const now = Date.now();

  const existing = (ipBuckets.get(clientIp) ?? []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (existing.length >= MAX_REQUESTS_PER_IP) {
    return 'Too many email requests from this network. Please wait a few minutes.';
  }
  existing.push(now);
  ipBuckets.set(clientIp, existing);

  if (!allowResend) {
    const lastSent = recentRecipientSends.get(email);
    if (lastSent && now - lastSent < EMAIL_COOLDOWN_MS) {
      return 'A welcome email was already sent to this address recently.';
    }
  }

  return null;
}

export async function sendWelcomeEmailServer(
  input: SendWelcomeEmailInput,
  options: { clientIp: string; siteOrigin?: string }
): Promise<SendWelcomeEmailResult> {
  if (typeof input.email !== 'string') {
    return {
      status: 400,
      body: { sent: false, configured: true, message: 'A valid email address is required.' },
    };
  }

  const email = normalizeEmail(input.email);
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return {
      status: 400,
      body: { sent: false, configured: true, message: 'Please provide a valid email address.' },
    };
  }

  const name =
    typeof input.name === 'string'
      ? input.name.replace(/[\r\n]+/g, ' ').trim().slice(0, 120)
      : '';
  const role: WelcomeEmailRole = input.role === 'Brand' ? 'Brand' : 'Creator';

  const rateLimitMessage = checkRateLimit(
    options.clientIp || 'unknown',
    email,
    Boolean(input.allowResend)
  );
  if (rateLimitMessage) {
    return {
      status: 429,
      body: { sent: false, configured: true, message: rateLimitMessage },
    };
  }

  const { subject, html, text } = buildWelcomeEmail(
    { email, name, role },
    options.siteOrigin || cleanEnv(process.env.APP_URL) || 'https://collab.in'
  );

  const replyTo = cleanEnv(process.env.EMAIL_REPLY_TO) || 'hello@collab.in';

  // Provider 1: Resend HTTPS API
  const resendApiKey = cleanEnv(process.env.RESEND_API_KEY);
  if (resendApiKey) {
    const fromAddress = cleanEnv(process.env.EMAIL_FROM) || 'COLLAB <hello@collab.in>';
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [email],
          reply_to: replyTo,
          subject,
          html,
          text,
        }),
      });

      if (!response.ok) {
        const errJson = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        const providerReason =
          typeof errJson?.message === 'string' && errJson.message.trim()
            ? errJson.message.trim().slice(0, 220)
            : 'Verify your sender domain and EMAIL_FROM in Resend.';
        return {
          status: 502,
          body: {
            sent: false,
            configured: true,
            provider: 'resend',
            message: `Resend rejected delivery: ${providerReason}`,
          },
        };
      }

      recentRecipientSends.set(email, Date.now());
      return {
        status: 200,
        body: {
          sent: true,
          configured: true,
          provider: 'resend',
          message: 'Welcome pre-release email sent via Resend.',
        },
      };
    } catch {
      return {
        status: 502,
        body: {
          sent: false,
          configured: true,
          provider: 'resend',
          message: 'Could not connect to Resend API.',
        },
      };
    }
  }

  // Provider 2: Standard SMTP (Google Workspace, Gmail App Password, Zoho, etc.)
  const smtpHost = cleanEnv(process.env.SMTP_HOST);
  const smtpUser = cleanEnv(process.env.SMTP_USER);
  const smtpPass = cleanEnv(process.env.SMTP_PASS);
  const smtpPort = Number(cleanEnv(process.env.SMTP_PORT) || 587);

  if (smtpHost && smtpUser && smtpPass) {
    const fromAddress =
      cleanEnv(process.env.EMAIL_FROM) || `COLLAB <${smtpUser}>`;
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: fromAddress,
        to: email,
        replyTo,
        subject,
        html,
        text,
      });

      recentRecipientSends.set(email, Date.now());
      return {
        status: 200,
        body: {
          sent: true,
          configured: true,
          provider: 'smtp',
          message: 'Welcome pre-release email sent via SMTP.',
        },
      };
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const responseCode =
        typeof err === 'object' && err !== null && 'responseCode' in err
          ? Number((err as { responseCode?: unknown }).responseCode)
          : 0;
      const hint =
        responseCode === 535 || code === 'EAUTH'
          ? 'Authentication failed — check SMTP_USER and use a 16-character App Password for SMTP_PASS.'
          : code === 'ECONNECTION' || code === 'ETIMEDOUT'
            ? `Could not connect to ${smtpHost}:${smtpPort}. Verify SMTP_HOST and SMTP_PORT (587 or 465).`
            : 'SMTP delivery failed. Verify SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and EMAIL_FROM.';
      return {
        status: 502,
        body: {
          sent: false,
          configured: true,
          provider: 'smtp',
          message: hint,
        },
      };
    }
  }

  return {
    status: 200,
    body: {
      sent: false,
      configured: false,
      message:
        'Email delivery is not configured yet. Add RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS to environment variables and redeploy.',
    },
  };
}
