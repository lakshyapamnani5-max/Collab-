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
    options.siteOrigin || process.env.APP_URL || 'https://collab.in'
  );

  const fromAddress = (process.env.EMAIL_FROM || 'COLLAB <hello@collab.in>').replace(
    /[\r\n]/g,
    ''
  );
  const replyTo = (process.env.EMAIL_REPLY_TO || 'hello@collab.in').replace(/[\r\n]/g, '');

  // Provider 1: Resend HTTPS API (recommended for Vercel & Cloud Run)
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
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
        return {
          status: 502,
          body: {
            sent: false,
            configured: true,
            provider: 'resend',
            message: 'Email provider rejected the delivery request. Verify your sender domain in Resend.',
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
          message: 'Welcome pre-release email sent.',
        },
      };
    } catch {
      return {
        status: 502,
        body: {
          sent: false,
          configured: true,
          provider: 'resend',
          message: 'Could not connect to email delivery service.',
        },
      };
    }
  }

  // Provider 2: Standard SMTP (Gmail App Password, Zoho Mail, Workspace, Postmark, etc.)
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);

  if (smtpHost && smtpUser && smtpPass) {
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
          message: 'Welcome pre-release email sent.',
        },
      };
    } catch {
      return {
        status: 502,
        body: {
          sent: false,
          configured: true,
          provider: 'smtp',
          message: 'SMTP delivery failed. Verify your SMTP credentials and port configuration.',
        },
      };
    }
  }

  // Graceful fallback when mail secrets are not yet configured in environment
  return {
    status: 200,
    body: {
      sent: false,
      configured: false,
      message:
        'Email delivery is not configured yet. Add RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS to environment variables.',
    },
  };
}
