export type WelcomeEmailRole = 'Creator' | 'Brand';
export type EmailTemplateId = 'welcome' | 'instagram' | 'custom';

export interface WelcomeEmailPayload {
  email: string;
  name?: string;
  role: WelcomeEmailRole;
}

export interface CustomEmailDetailRow {
  label: string;
  value: string;
}

export interface CustomEmailDraft {
  subject: string;
  eyebrow: string;
  heading: string;
  lead: string;
  body: string;
  closingNote: string;
  showDetails: boolean;
  details: CustomEmailDetailRow[];
  showCta: boolean;
  ctaLabel: string;
  ctaUrl: string;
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

export function sanitizeEmailCtaUrl(rawUrl: string): string {
  const trimmed = rawUrl.replace(/[\r\n]/g, '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function interpolateEmailTokens(
  text: string,
  name: string,
  role: WelcomeEmailRole
): string {
  const cleanName = sanitizeSingleLine(name, 120);
  let output = text;
  if (cleanName) {
    output = output.replace(/\{\{\s*name\s*\}\}/gi, cleanName);
  } else {
    output = output
      .replace(/,\s*\{\{\s*name\s*\}\}/gi, '')
      .replace(/\{\{\s*name\s*\}\}/gi, 'there');
  }
  output = output.replace(/\{\{\s*role\s*\}\}/gi, role);
  return output;
}

export const EMAIL_BUILDER_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  draft: CustomEmailDraft;
}> = [
  {
    id: 'announcement',
    label: 'Launch Update',
    draft: {
      subject: 'An update from COLLAB',
      eyebrow: 'PRE-RELEASE UPDATE',
      heading: 'Something new is arriving, {{name}}.',
      lead: 'Thank you for being part of the COLLAB pre-release community.',
      body: 'We have been crafting the next chapter of creator and brand collaboration, and your {{role}} cohort is getting closer to launch.\n\nWe will share your private invite link right here as soon as onboarding opens.',
      closingNote:
        'Follow our progress on Instagram or reply directly to this email anytime.',
      showDetails: true,
      details: [
        { label: 'Account Track', value: '{{role}}' },
        { label: 'Status', value: 'Pre-Release Member' },
      ],
      showCta: true,
      ctaLabel: 'Visit COLLAB',
      ctaUrl: 'https://collabapp.in',
    },
  },
  {
    id: 'instagram',
    label: 'Follow Instagram',
    draft: {
      subject: 'Follow COLLAB on Instagram for live pre-release updates',
      eyebrow: 'STAY CONNECTED',
      heading: 'Follow COLLAB on Instagram, {{name}}.',
      lead: 'Do not miss a single pre-release drop or launch update.',
      body: 'We are sharing sneak peeks, pre-release rollout dates, and early collaboration drops on Instagram before anywhere else.',
      closingNote:
        'Tap below to follow @_collab_app and turn on notifications so you are first in line when your cohort opens.',
      showDetails: true,
      details: [
        { label: 'Official Instagram', value: '@_collab_app' },
        { label: 'What we share', value: 'Launch dates, previews & cohort alerts' },
      ],
      showCta: true,
      ctaLabel: 'Follow @_collab_app on Instagram',
      ctaUrl: 'https://instagram.com/_collab_app',
    },
  },
  {
    id: 'invite',
    label: 'Cohort Invite',
    draft: {
      subject: 'Your COLLAB pre-release invite is ready',
      eyebrow: 'PRIVATE INVITATION',
      heading: 'You are in, {{name}}.',
      lead: 'Your private pre-release access for COLLAB is now open.',
      body: 'As an early {{role}} member, you can now explore COLLAB ahead of our public release and help shape the experience with direct feedback to our founding team.',
      closingNote:
        'Need help getting started? Reply directly to this email and we will assist you personally.',
      showDetails: true,
      details: [
        { label: 'Account Track', value: '{{role}}' },
        { label: 'Cohort Access', value: 'Active Now' },
      ],
      showCta: true,
      ctaLabel: 'Open COLLAB',
      ctaUrl: 'https://collabapp.in',
    },
  },
  {
    id: 'blank',
    label: 'Blank',
    draft: {
      subject: 'Hello from COLLAB',
      eyebrow: 'COLLAB',
      heading: 'Hello, {{name}}.',
      lead: '',
      body: 'Write your message here. Separate paragraphs with a blank line.',
      closingNote: '',
      showDetails: false,
      details: [
        { label: 'Detail', value: 'Value' },
      ],
      showCta: false,
      ctaLabel: 'Learn more',
      ctaUrl: 'https://collabapp.in',
    },
  },
];

export function buildCustomCollabEmail(
  draft: CustomEmailDraft,
  recipient: { name?: string; role?: WelcomeEmailRole },
  siteOrigin = 'https://collabapp.in'
): RenderedWelcomeEmail {
  const safeRole: WelcomeEmailRole = recipient.role === 'Brand' ? 'Brand' : 'Creator';
  const safeName = sanitizeSingleLine(recipient.name ?? '', 120);

  const subject = sanitizeSingleLine(
    interpolateEmailTokens(draft.subject || 'Update from COLLAB', safeName, safeRole),
    160
  );
  const eyebrow = sanitizeSingleLine(
    interpolateEmailTokens(draft.eyebrow || '', safeName, safeRole),
    60
  );
  const heading = sanitizeSingleLine(
    interpolateEmailTokens(draft.heading || 'Hello from COLLAB.', safeName, safeRole),
    160
  );
  const lead = sanitizeSingleLine(
    interpolateEmailTokens(draft.lead || '', safeName, safeRole),
    240
  );
  const bodyRaw = interpolateEmailTokens(draft.body || '', safeName, safeRole)
    .replace(/\r\n/g, '\n')
    .slice(0, 4000);
  const paragraphs = bodyRaw
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const closingNote = interpolateEmailTokens(draft.closingNote || '', safeName, safeRole)
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, 600);

  const validDetails = draft.showDetails
    ? (draft.details || [])
        .slice(0, 4)
        .map((row) => ({
          label: sanitizeSingleLine(
            interpolateEmailTokens(row.label || '', safeName, safeRole),
            60
          ),
          value: sanitizeSingleLine(
            interpolateEmailTokens(row.value || '', safeName, safeRole),
            120
          ),
        }))
        .filter((row) => row.label && row.value)
    : [];

  const safeCtaUrl = draft.showCta ? sanitizeEmailCtaUrl(draft.ctaUrl || '') : '';
  const safeCtaLabel = draft.showCta
    ? sanitizeSingleLine(
        interpolateEmailTokens(draft.ctaLabel || '', safeName, safeRole),
        60
      )
    : '';

  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  const logoUrl = `${cleanOrigin}/assets/aistudio/file_00000000e91c8208929df1fe883a92bd_8beebca2.png`;

  const eyebrowHtml = eyebrow
    ? `<p style="margin:0 0 12px 0;font-size:11px;font-weight:600;letter-spacing:0.24em;text-transform:uppercase;color:#A348F5;">${escapeHtml(
        eyebrow
      )}</p>`
    : '';

  const leadHtml = lead
    ? `<p style="margin:0 0 16px 0;font-size:16px;line-height:1.65;color:#ffffff;">${escapeHtml(
        lead
      )}</p>`
    : '';

  const bodyHtml = paragraphs
    .map((paragraph, idx) => {
      const marginBottom =
        idx === paragraphs.length - 1 ? (validDetails.length > 0 || closingNote || (safeCtaUrl && safeCtaLabel) ? '24px' : '0') : '14px';
      const escaped = escapeHtml(paragraph).replace(/\n/g, '<br />');
      return `<p style="margin:0 0 ${marginBottom} 0;font-size:14px;line-height:1.7;color:#AAA4B7;">${escaped}</p>`;
    })
    .join('\n                ');

  const detailsHtml =
    validDetails.length > 0
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#080610;border:1px solid #1E1630;border-radius:12px;margin-bottom:28px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                        ${validDetails
                          .map((row, index) => {
                            const isFirst = index === 0;
                            const isLast = index === validDetails.length - 1;
                            const borderTop = isFirst ? '' : 'border-top:1px solid #1A132A;';
                            const padTop = isFirst ? '' : 'padding-top:8px;';
                            const padBottom = isLast ? '' : 'padding-bottom:8px;';
                            const valueColor = isFirst ? '#C34CFF' : '#ffffff';
                            return `<tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;${padTop}${padBottom}${borderTop}">${escapeHtml(
                              row.label
                            )}</td>
                          <td align="right" style="font-size:13px;font-weight:500;color:${valueColor};${padTop}${padBottom}${borderTop}">${escapeHtml(
                              row.value
                            )}</td>
                        </tr>`;
                          })
                          .join('\n                        ')}
                      </table>
                    </td>
                  </tr>
                </table>`
      : '';

  const closingHtml = closingNote
    ? `<p style="margin:0 0 ${safeCtaUrl && safeCtaLabel ? '28px' : '0'} 0;font-size:14px;line-height:1.7;color:#AAA4B7;">${escapeHtml(
        closingNote
      ).replace(/\n/g, '<br />')}</p>`
    : '';

  const ctaHtml =
    safeCtaUrl && safeCtaLabel
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" style="border-radius:999px;background:linear-gradient(90deg,#7928E8 0%,#A348F5 55%,#C34CFF 100%);">
                      <a href="${escapeHtml(
                        safeCtaUrl
                      )}" target="_blank" rel="noreferrer" style="display:inline-block;padding:13px 28px;font-size:13px;font-weight:500;color:#ffffff;text-decoration:none;letter-spacing:0.02em;">
                        ${escapeHtml(safeCtaLabel)} &rarr;
                      </a>
                    </td>
                  </tr>
                </table>`
      : '';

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
            <tr>
              <td style="height:3px;background:linear-gradient(90deg,#7928E8 0%,#A348F5 55%,#C34CFF 100%);font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td align="center" style="padding:40px 36px 24px 36px;">
                <img src="${escapeHtml(logoUrl)}" alt="COLLAB" width="76" height="69" style="display:block;border:0;outline:none;text-decoration:none;margin:0 auto 14px auto;" />
                <div style="font-size:15px;font-weight:600;letter-spacing:0.28em;color:#ffffff;padding-left:0.28em;">COLLAB</div>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 36px 32px 36px;">
                ${eyebrowHtml}
                <h1 style="margin:0 0 18px 0;font-size:28px;line-height:1.22;font-weight:500;letter-spacing:-0.02em;color:#ffffff;">
                  ${escapeHtml(heading)}
                </h1>
                ${leadHtml}
                ${bodyHtml}
                ${detailsHtml}
                ${closingHtml}
                ${ctaHtml}
              </td>
            </tr>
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

  const textParts: string[] = [heading];
  if (lead) textParts.push('', lead);
  if (paragraphs.length > 0) textParts.push('', paragraphs.join('\n\n'));
  if (validDetails.length > 0) {
    textParts.push(
      '',
      ...validDetails.map((row) => `${row.label}: ${row.value}`)
    );
  }
  if (closingNote) textParts.push('', closingNote);
  if (safeCtaUrl && safeCtaLabel) {
    textParts.push('', `${safeCtaLabel}: ${safeCtaUrl}`);
  }
  textParts.push(
    '',
    'Create together. Grow together.',
    'COLLAB · hello@collab.in · https://instagram.com/_collab_app'
  );

  return { subject, html, text: textParts.join('\n') };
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
