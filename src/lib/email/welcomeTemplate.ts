export type WelcomeEmailRole = 'Creator' | 'Brand';
export type EmailTemplateId = 'welcome' | 'instagram';

export interface WelcomeEmailPayload {
  email: string;
  name?: string;
  role: WelcomeEmailRole;
}

export interface RenderedWelcomeEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeSingleLine(value: string, maxLength: number): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLength);
}

export function buildWelcomeEmail(
  payload: WelcomeEmailPayload,
  siteOrigin = 'https://collabapp.in'
): RenderedWelcomeEmail {
  const safeName = sanitizeSingleLine(payload.name ?? '', 120);
  const safeRole: WelcomeEmailRole = payload.role === 'Brand' ? 'Brand' : 'Creator';
  const greetingName = safeName ? `, ${escapeHtml(safeName)}` : '';
  const plainGreetingName = safeName ? `, ${safeName}` : '';

  const roleLine =
    safeRole === 'Brand'
      ? 'As a Brand pre-release member, you will be among the first teams to discover vetted creators, explore curated portfolios, and initiate direct collaborations.'
      : 'As a Creator pre-release member, you will be among the first to build your COLLAB portfolio, get discovered by aligned brands, and receive direct collaboration opportunities.';

  const subject = 'Welcome to COLLAB — You have been selected for pre-release';
  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  const logoUrl = `${cleanOrigin}/assets/aistudio/file_00000000e91c8208929df1fe883a92bd_8beebca2.png`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="supported-color-schemes" content="dark" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#080610;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#080610;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;background-color:#0D0818;border:1px solid #221A34;border-radius:20px;overflow:hidden;">
            <!-- Top Violet Accent Bar -->
            <tr>
              <td style="height:3px;background:linear-gradient(90deg,#7928E8 0%,#A348F5 55%,#C34CFF 100%);font-size:0;line-height:0;">&nbsp;</td>
            </tr>

            <!-- Header Brand Lockup -->
            <tr>
              <td align="center" style="padding:40px 36px 24px 36px;">
                <img src="${escapeHtml(logoUrl)}" alt="COLLAB" width="76" height="69" style="display:block;border:0;outline:none;text-decoration:none;margin:0 auto 14px auto;" />
                <div style="font-size:15px;font-weight:600;letter-spacing:0.28em;color:#ffffff;padding-left:0.28em;">COLLAB</div>
              </td>
            </tr>

            <!-- Main Message -->
            <tr>
              <td style="padding:8px 36px 32px 36px;">
                <p style="margin:0 0 12px 0;font-size:11px;font-weight:600;letter-spacing:0.24em;text-transform:uppercase;color:#A348F5;">
                  PRE-RELEASE SELECTION
                </p>
                <h1 style="margin:0 0 18px 0;font-size:28px;line-height:1.22;font-weight:500;letter-spacing:-0.02em;color:#ffffff;">
                  Welcome to COLLAB${greetingName}.
                </h1>
                <p style="margin:0 0 16px 0;font-size:16px;line-height:1.65;color:#ffffff;">
                  You have been selected for pre-release access.
                </p>
                <p style="margin:0 0 24px 0;font-size:14px;line-height:1.7;color:#AAA4B7;">
                  ${escapeHtml(roleLine)}
                </p>

                <!-- Details Box -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#080610;border:1px solid #1E1630;border-radius:12px;margin-bottom:28px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-bottom:6px;">
                            Account Track
                          </td>
                          <td align="right" style="font-size:13px;font-weight:500;color:#C34CFF;padding-bottom:6px;">
                            ${escapeHtml(safeRole)}
                          </td>
                        </tr>
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-top:6px;border-top:1px solid #1A132A;">
                            Status
                          </td>
                          <td align="right" style="font-size:13px;font-weight:500;color:#ffffff;padding-top:6px;border-top:1px solid #1A132A;">
                            Selected for Pre-Release
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 28px 0;font-size:14px;line-height:1.7;color:#AAA4B7;">
                  We will send your private onboarding link as soon as your pre-release cohort opens. In the meantime, follow our updates on Instagram or reply directly to this email if you would like to share what you are building.
                </p>

                <!-- Primary CTA -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" style="border-radius:999px;background:linear-gradient(90deg,#7928E8 0%,#A348F5 100%);">
                      <a href="https://instagram.com/_collab_app" target="_blank" rel="noreferrer" style="display:inline-block;padding:13px 28px;font-size:13px;font-weight:500;color:#ffffff;text-decoration:none;letter-spacing:0.02em;">
                        Follow @_collab_app &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:22px 36px 28px 36px;border-top:1px solid #1E1630;">
                <p style="margin:0 0 6px 0;font-size:13px;color:#ffffff;font-weight:500;">
                  Create together. <span style="color:#A348F5;">Grow together.</span>
                </p>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#7C768C;">
                  COLLAB &middot; <a href="mailto:hello@collab.in" style="color:#AAA4B7;text-decoration:none;">hello@collab.in</a> &middot; <a href="https://instagram.com/_collab_app" style="color:#AAA4B7;text-decoration:none;">@_collab_app</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Welcome to COLLAB${plainGreetingName}.`,
    '',
    'You have been selected for pre-release access.',
    '',
    roleLine,
    '',
    `Account Track: ${safeRole}`,
    'Status: Selected for Pre-Release',
    '',
    'We will send your private onboarding link as soon as your pre-release cohort opens.',
    '',
    'Create together. Grow together.',
    'COLLAB · hello@collab.in · https://instagram.com/_collab_app',
  ].join('\n');

  return { subject, html, text };
}

export function buildInstagramUpdatesEmail(
  payload: WelcomeEmailPayload,
  siteOrigin = 'https://collabapp.in'
): RenderedWelcomeEmail {
  const safeName = sanitizeSingleLine(payload.name ?? '', 120);
  const safeRole: WelcomeEmailRole = payload.role === 'Brand' ? 'Brand' : 'Creator';
  const greetingName = safeName ? `, ${escapeHtml(safeName)}` : '';
  const plainGreetingName = safeName ? `, ${safeName}` : '';

  const roleHighlight =
    safeRole === 'Brand'
      ? 'We are sharing early product previews, pre-release rollout dates, and curated creator spotlights on Instagram before anywhere else.'
      : 'We are sharing sneak peeks of creator portfolios, pre-release rollout dates, and first-wave brand collaboration drops on Instagram before anywhere else.';

  const subject = 'Follow COLLAB on Instagram for live pre-release updates';
  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  const logoUrl = `${cleanOrigin}/assets/aistudio/file_00000000e91c8208929df1fe883a92bd_8beebca2.png`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="supported-color-schemes" content="dark" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#080610;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#080610;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;background-color:#0D0818;border:1px solid #221A34;border-radius:20px;overflow:hidden;">
            <!-- Top Violet-Magenta Accent Bar -->
            <tr>
              <td style="height:3px;background:linear-gradient(90deg,#7928E8 0%,#A348F5 55%,#C34CFF 100%);font-size:0;line-height:0;">&nbsp;</td>
            </tr>

            <!-- Header Brand Lockup -->
            <tr>
              <td align="center" style="padding:40px 36px 24px 36px;">
                <img src="${escapeHtml(logoUrl)}" alt="COLLAB" width="76" height="69" style="display:block;border:0;outline:none;text-decoration:none;margin:0 auto 14px auto;" />
                <div style="font-size:15px;font-weight:600;letter-spacing:0.28em;color:#ffffff;padding-left:0.28em;">COLLAB</div>
              </td>
            </tr>

            <!-- Main Message -->
            <tr>
              <td style="padding:8px 36px 32px 36px;">
                <p style="margin:0 0 12px 0;font-size:11px;font-weight:600;letter-spacing:0.24em;text-transform:uppercase;color:#C34CFF;">
                  STAY CONNECTED
                </p>
                <h1 style="margin:0 0 18px 0;font-size:28px;line-height:1.22;font-weight:500;letter-spacing:-0.02em;color:#ffffff;">
                  Follow COLLAB on Instagram${greetingName}.
                </h1>
                <p style="margin:0 0 16px 0;font-size:16px;line-height:1.65;color:#ffffff;">
                  Do not miss a single pre-release drop or launch update.
                </p>
                <p style="margin:0 0 24px 0;font-size:14px;line-height:1.7;color:#AAA4B7;">
                  ${escapeHtml(roleHighlight)}
                </p>

                <!-- Instagram Profile Card -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#080610;border:1px solid #1E1630;border-radius:12px;margin-bottom:28px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-bottom:6px;">
                            Official Instagram
                          </td>
                          <td align="right" style="font-size:13px;font-weight:600;color:#C34CFF;padding-bottom:6px;">
                            @_collab_app
                          </td>
                        </tr>
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-top:6px;border-top:1px solid #1A132A;">
                            What we share
                          </td>
                          <td align="right" style="font-size:13px;font-weight:500;color:#ffffff;padding-top:6px;border-top:1px solid #1A132A;">
                            Launch dates, previews &amp; cohort alerts
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 28px 0;font-size:14px;line-height:1.7;color:#AAA4B7;">
                  Tap below to follow <strong style="color:#ffffff;font-weight:500;">@_collab_app</strong> and turn on notifications so you are first in line when your pre-release cohort opens.
                </p>

                <!-- Primary CTA -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" style="border-radius:999px;background:linear-gradient(90deg,#7928E8 0%,#A348F5 55%,#C34CFF 100%);">
                      <a href="https://instagram.com/_collab_app" target="_blank" rel="noreferrer" style="display:inline-block;padding:13px 28px;font-size:13px;font-weight:500;color:#ffffff;text-decoration:none;letter-spacing:0.02em;">
                        Follow @_collab_app on Instagram &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:22px 36px 28px 36px;border-top:1px solid #1E1630;">
                <p style="margin:0 0 6px 0;font-size:13px;color:#ffffff;font-weight:500;">
                  Create together. <span style="color:#A348F5;">Grow together.</span>
                </p>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#7C768C;">
                  COLLAB &middot; <a href="mailto:hello@collab.in" style="color:#AAA4B7;text-decoration:none;">hello@collab.in</a> &middot; <a href="https://instagram.com/_collab_app" style="color:#AAA4B7;text-decoration:none;">@_collab_app</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Follow COLLAB on Instagram${plainGreetingName}.`,
    '',
    'Do not miss a single pre-release drop or launch update.',
    '',
    roleHighlight,
    '',
    'Official Instagram: @_collab_app',
    'Link: https://instagram.com/_collab_app',
    '',
    'Follow @_collab_app to get launch dates, previews, and cohort alerts first.',
    '',
    'Create together. Grow together.',
    'COLLAB · hello@collab.in · https://instagram.com/_collab_app',
  ].join('\n');

  return { subject, html, text };
}

export function buildEmailByTemplate(
  template: EmailTemplateId,
  payload: WelcomeEmailPayload,
  siteOrigin = 'https://collabapp.in'
): RenderedWelcomeEmail {
  return template === 'instagram'
    ? buildInstagramUpdatesEmail(payload, siteOrigin)
    : buildWelcomeEmail(payload, siteOrigin);
}

export function buildWelcomeMailtoHref(payload: WelcomeEmailPayload): string {
  const { subject, text } = buildWelcomeEmail(payload);
  const recipient = sanitizeSingleLine(payload.email, 254);
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(text)}`;
}

export function buildInstagramMailtoHref(payload: WelcomeEmailPayload): string {
  const { subject, text } = buildInstagramUpdatesEmail(payload);
  const recipient = sanitizeSingleLine(payload.email, 254);
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(text)}`;
}
