import type { IncomingMessage, ServerResponse } from 'http';
import { sendWelcomeEmailServer } from '../src/lib/email/sendWelcomeEmailServer';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (payload: unknown) => void;
}

async function parseBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ sent: false, configured: true, message: 'Method not allowed.' });
    return;
  }

  const body = await parseBody(req);
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]?.trim() || 'unknown'
      : req.socket?.remoteAddress || 'unknown';

  const proto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto']
      : 'https';
  const host =
    typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host']
      : typeof req.headers.host === 'string'
        ? req.headers.host
        : '';
  const siteOrigin = host ? `${proto}://${host}` : undefined;

  const result = await sendWelcomeEmailServer(
    {
      email: body.email,
      name: body.name,
      role: body.role,
      allowResend: Boolean(body.allowResend),
    },
    { clientIp, siteOrigin }
  );

  res.status(result.status).json(result.body);
}
