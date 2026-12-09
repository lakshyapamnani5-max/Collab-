import { WelcomeEmailPayload } from './welcomeTemplate';

export interface WelcomeEmailResponse {
  sent: boolean;
  configured: boolean;
  provider?: 'resend' | 'smtp';
  message: string;
}

export async function triggerWelcomeEmail(
  payload: WelcomeEmailPayload & { allowResend?: boolean }
): Promise<WelcomeEmailResponse> {
  try {
    const response = await fetch('/api/send-welcome-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: payload.email,
        name: payload.name ?? '',
        role: payload.role,
        allowResend: Boolean(payload.allowResend),
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        sent: false,
        configured: false,
        message:
          'The /api/send-welcome-email route was not reached (returned HTML instead of JSON). Redeploy your app with the updated vercel.json.',
      };
    }

    const data = (await response.json().catch(() => null)) as WelcomeEmailResponse | null;
    if (data && typeof data.sent === 'boolean') {
      return data;
    }

    return {
      sent: false,
      configured: true,
      message: 'Unable to confirm welcome email delivery.',
    };
  } catch {
    return {
      sent: false,
      configured: false,
      message: 'Email delivery endpoint could not be reached.',
    };
  }
}
