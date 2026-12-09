import fs from 'fs';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const IP_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_IP = 8;
const MAX_ADMIN_REQUESTS_PER_IP = 150;
const EMAIL_COOLDOWN_MS = 10 * 60 * 1000;

const ADMIN_ALLOWLIST_SET = new Set([
  'lakshaypamnani2@gmail.com',
  'diyaartani003@gmail.com',
]);

const ipBuckets = new Map();
const recentRecipientSends = new Map();
let cachedFirebaseApiKey = null;

function cleanEnv(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let val = raw.replace(/[\r\n]/g, '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function getFirebaseWebApiKey() {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey;
  const envKey = cleanEnv(process.env.FIREBASE_WEB_API_KEY);
  if (envKey) {
    cachedFirebaseApiKey = envKey;
    return cachedFirebaseApiKey;
  }
  try {
    const raw = fs.readFileSync(
      new URL('../src/lib/firebase/firebase-config.json', import.meta.url),
      'utf8'
    );
    const parsed = JSON.parse(raw);
    cachedFirebaseApiKey = typeof parsed?.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    cachedFirebaseApiKey = '';
  }
  return cachedFirebaseApiKey;
}

async function verifyAuthorizedAdmin(req) {
  const authHeader =
    typeof req.headers?.authorization === 'string'
      ? req.headers.authorization
      : typeof req.headers?.Authorization === 'string'
        ? req.headers.Authorization
        : '';

  if (!authHeader.startsWith('Bearer ')) {
    return { authorized: false, email: null };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    return { authorized: false, email: null };
  }

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    return { authorized: false, email: null };
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!response.ok) {
      return { authorized: false, email: null };
    }

    const data = await response.json().catch(() => null);
    const account = Array.isArray(data?.users) ? data.users[0] : null;
    const email = typeof account?.email === 'string' ? account.email.trim().toLowerCase() : '';
    const emailVerified = Boolean(account?.emailVerified);

    if (email && emailVerified && ADMIN_ALLOWLIST_SET.has(email)) {
      return { authorized: true, email };
    }
    return { authorized: false, email: email || null };
  } catch {
    return { authorized: false, email: null };
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildWelcomeHtmlAndText(name, role, siteOrigin) {
  const greetingName = name ? `, ${escapeHtml(name)}` : '';
  const plainGreetingName = name ? `, ${name}` : '';
  const roleLine =
    role === 'Brand'
      ? 'As a Brand pre-release member, you will be among the first teams to discover vetted creators, explore curated portfolios, and initiate direct collaborations.'
      : 'As a Creator pre-release member, you will be among the first to build your COLLAB portfolio, get discovered by aligned brands, and receive direct collaboration opportunities.';

  const subject = 'Welcome to COLLAB — You have been selected for pre-release';
  const cleanOrigin = String(siteOrigin || 'https://collabapp.in').replace(/\/+$/, '');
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
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#080610;border:1px solid #1E1630;border-radius:12px;margin-bottom:28px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-bottom:6px;">Account Track</td>
                          <td align="right" style="font-size:13px;font-weight:500;color:#C34CFF;padding-bottom:6px;">${escapeHtml(role)}</td>
                        </tr>
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-top:6px;border-top:1px solid #1A132A;">Status</td>
                          <td align="right" style="font-size:13px;font-weight:500;color:#ffffff;padding-top:6px;border-top:1px solid #1A132A;">Selected for Pre-Release</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 28px 0;font-size:14px;line-height:1.7;color:#AAA4B7;">
                  We will send your private onboarding link as soon as your pre-release cohort opens. In the meantime, follow our updates on Instagram or reply directly to this email if you would like to share what you are building.
                </p>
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
    `Account Track: ${role}`,
    'Status: Selected for Pre-Release',
    '',
    'Create together. Grow together.',
    'COLLAB · hello@collab.in · https://instagram.com/_collab_app',
  ].join('\n');

  return { subject, html, text };
}

function buildInstagramHtmlAndText(name, role, siteOrigin) {
  const greetingName = name ? `, ${escapeHtml(name)}` : '';
  const plainGreetingName = name ? `, ${name}` : '';
  const roleHighlight =
    role === 'Brand'
      ? 'We are sharing early product previews, pre-release rollout dates, and curated creator spotlights on Instagram before anywhere else.'
      : 'We are sharing sneak peeks of creator portfolios, pre-release rollout dates, and first-wave brand collaboration drops on Instagram before anywhere else.';

  const subject = 'Follow COLLAB on Instagram for live pre-release updates';
  const cleanOrigin = String(siteOrigin || 'https://collabapp.in').replace(/\/+$/, '');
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
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#080610;border:1px solid #1E1630;border-radius:12px;margin-bottom:28px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-bottom:6px;">Official Instagram</td>
                          <td align="right" style="font-size:13px;font-weight:600;color:#C34CFF;padding-bottom:6px;">@_collab_app</td>
                        </tr>
                        <tr>
                          <td style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#AAA4B7;padding-top:6px;border-top:1px solid #1A132A;">What we share</td>
                          <td align="right" style="font-size:13px;font-weight:500;color:#ffffff;padding-top:6px;border-top:1px solid #1A132A;">Launch dates, previews &amp; cohort alerts</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 28px 0;font-size:14px;line-height:1.7;color:#AAA4B7;">
                  Tap below to follow <strong style="color:#ffffff;font-weight:500;">@_collab_app</strong> and turn on notifications so you are first in line when your pre-release cohort opens.
                </p>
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

function sanitizeSingleLine(value, maxLength) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, maxLength);
}

function sanitizeCtaUrl(rawUrl) {
  const trimmed = String(rawUrl ?? '').replace(/[\r\n]/g, '').trim();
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

function interpolateTokens(text, name, role) {
  const cleanName = sanitizeSingleLine(name, 120);
  let output = String(text ?? '');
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

function buildCustomHtmlAndText(custom, name, role, siteOrigin) {
  const draft = custom && typeof custom === 'object' ? custom : {};
  const subject = sanitizeSingleLine(
    interpolateTokens(draft.subject || '', name, role),
    160
  );
  const eyebrow = sanitizeSingleLine(
    interpolateTokens(draft.eyebrow || '', name, role),
    60
  );
  const heading = sanitizeSingleLine(
    interpolateTokens(draft.heading || '', name, role),
    160
  );
  const lead = sanitizeSingleLine(
    interpolateTokens(draft.lead || '', name, role),
    240
  );
  const bodyRaw = interpolateTokens(draft.body || '', name, role)
    .replace(/\r\n/g, '\n')
    .slice(0, 4000);
  const paragraphs = bodyRaw
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const closingNote = interpolateTokens(draft.closingNote || '', name, role)
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, 600);

  const validDetails =
    draft.showDetails && Array.isArray(draft.details)
      ? draft.details
          .slice(0, 4)
          .map((row) => ({
            label: sanitizeSingleLine(interpolateTokens(row?.label || '', name, role), 60),
            value: sanitizeSingleLine(interpolateTokens(row?.value || '', name, role), 120),
          }))
          .filter((row) => row.label && row.value)
      : [];

  const safeCtaUrl = draft.showCta ? sanitizeCtaUrl(draft.ctaUrl || '') : '';
  const safeCtaLabel = draft.showCta
    ? sanitizeSingleLine(interpolateTokens(draft.ctaLabel || '', name, role), 60)
    : '';

  if (!subject || !heading || (paragraphs.length === 0 && !lead)) {
    return null;
  }

  const cleanOrigin = String(siteOrigin || 'https://collabapp.in').replace(/\/+$/, '');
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
        idx === paragraphs.length - 1
          ? validDetails.length > 0 || closingNote || (safeCtaUrl && safeCtaLabel)
            ? '24px'
            : '0'
          : '14px';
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

  const textParts = [heading];
  if (lead) textParts.push('', lead);
  if (paragraphs.length > 0) textParts.push('', paragraphs.join('\n\n'));
  if (validDetails.length > 0) {
    textParts.push('', ...validDetails.map((row) => `${row.label}: ${row.value}`));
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

async function readRawBody(req) {
  const chunks = [];
  let totalBytes = 0;
  const maxBytes = 32 * 1024;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) throw new Error('Payload too large');
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function parseBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  try {
    const raw = await readRawBody(req);
    if (!raw.trim()) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  try {
    const resendApiKey = cleanEnv(process.env.RESEND_API_KEY);
    const smtpHost = cleanEnv(process.env.SMTP_HOST);
    const smtpUser = cleanEnv(process.env.SMTP_USER);
    const smtpPass = cleanEnv(process.env.SMTP_PASS);
    const smtpPort = Number(cleanEnv(process.env.SMTP_PORT) || 587);

    // Safe diagnostic GET check (exposes no secrets)
    if (req.method === 'GET') {
      const provider = resendApiKey
        ? 'resend'
        : smtpHost && smtpUser && smtpPass
          ? 'smtp'
          : null;
      sendJson(res, 200, {
        ok: true,
        configured: Boolean(provider),
        provider,
        templates: ['welcome', 'instagram', 'custom'],
      });
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { sent: false, configured: true, message: 'Method not allowed.' });
      return;
    }

    const body = await parseBody(req);
    const rawEmail =
      typeof body.email === 'string'
        ? body.email.replace(/[\r\n]/g, '').trim().toLowerCase()
        : '';
    if (!rawEmail || rawEmail.length > 254 || !EMAIL_PATTERN.test(rawEmail)) {
      sendJson(res, 400, {
        sent: false,
        configured: true,
        message: 'Please provide a valid email address.',
      });
      return;
    }

    const name =
      typeof body.name === 'string'
        ? body.name.replace(/[\r\n]+/g, ' ').trim().slice(0, 120)
        : '';
    const role = body.role === 'Brand' ? 'Brand' : 'Creator';
    const template =
      body.template === 'instagram'
        ? 'instagram'
        : body.template === 'custom'
          ? 'custom'
          : 'welcome';
    const allowResend = Boolean(body.allowResend);

    const adminCheck = await verifyAuthorizedAdmin(req);

    // Admin-only templates require verified allowlisted Firebase admin token
    if ((template === 'instagram' || template === 'custom') && !adminCheck.authorized) {
      sendJson(res, 403, {
        sent: false,
        configured: true,
        template,
        message: 'Only signed-in COLLAB admins can send this email template.',
      });
      return;
    }

    const forwarded = req.headers?.['x-forwarded-for'];
    const clientIp = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
        ? forwarded.split(',')[0]?.trim() || 'unknown'
        : req.socket?.remoteAddress || 'unknown';

    const now = Date.now();
    const bucketKey = adminCheck.authorized ? `admin:${adminCheck.email}` : `ip:${clientIp}`;
    const maxAllowed = adminCheck.authorized ? MAX_ADMIN_REQUESTS_PER_IP : MAX_REQUESTS_PER_IP;
    const existing = (ipBuckets.get(bucketKey) ?? []).filter((ts) => now - ts < IP_WINDOW_MS);
    if (existing.length >= maxAllowed) {
      sendJson(res, 429, {
        sent: false,
        configured: true,
        template,
        message: 'Too many email requests from this network. Please wait a few minutes.',
      });
      return;
    }
    existing.push(now);
    ipBuckets.set(bucketKey, existing);

    const cooldownKey = `${template}:${rawEmail}`;
    if (!(allowResend && adminCheck.authorized)) {
      const lastSent = recentRecipientSends.get(cooldownKey);
      if (lastSent && now - lastSent < EMAIL_COOLDOWN_MS) {
        sendJson(res, 429, {
          sent: false,
          configured: true,
          template,
          message: 'This email was already sent to this address recently.',
        });
        return;
      }
    }

    const proto =
      typeof req.headers?.['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto']
        : 'https';
    const host =
      typeof req.headers?.['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host']
        : typeof req.headers?.host === 'string'
          ? req.headers.host
          : '';
    const siteOrigin = host
      ? `${proto}://${host}`
      : cleanEnv(process.env.APP_URL) || 'https://collabapp.in';
    const replyTo = cleanEnv(process.env.EMAIL_REPLY_TO) || 'hello@collab.in';

    let rendered;
    if (template === 'custom') {
      rendered = buildCustomHtmlAndText(body.custom, name, role, siteOrigin);
      if (!rendered) {
        sendJson(res, 400, {
          sent: false,
          configured: true,
          template,
          message: 'Please provide a subject, headline, and message body before sending.',
        });
        return;
      }
    } else if (template === 'instagram') {
      rendered = buildInstagramHtmlAndText(name, role, siteOrigin);
    } else {
      rendered = buildWelcomeHtmlAndText(name, role, siteOrigin);
    }

    const { subject, html, text } = rendered;

    const templateLabel =
      template === 'custom'
        ? 'Custom HTML email'
        : template === 'instagram'
          ? 'Instagram follow updates email'
          : 'Welcome pre-release email';

    // Provider 1: Resend (uses native fetch — zero external packages needed)
    if (resendApiKey) {
      const fromAddress = cleanEnv(process.env.EMAIL_FROM) || 'COLLAB <hello@collabapp.in>';
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [rawEmail],
            reply_to: replyTo,
            subject,
            html,
            text,
          }),
        });

        if (!response.ok) {
          const errJson = await response.json().catch(() => null);
          const reason =
            typeof errJson?.message === 'string' && errJson.message.trim()
              ? errJson.message.trim().slice(0, 220)
              : 'Verify your sender domain and EMAIL_FROM in Resend.';
          sendJson(res, 422, {
            sent: false,
            configured: true,
            provider: 'resend',
            template,
            message: `Resend rejected delivery: ${reason}`,
          });
          return;
        }

        recentRecipientSends.set(cooldownKey, now);
        sendJson(res, 200, {
          sent: true,
          configured: true,
          provider: 'resend',
          template,
          message: `${templateLabel} sent via Resend.`,
        });
        return;
      } catch {
        sendJson(res, 422, {
          sent: false,
          configured: true,
          provider: 'resend',
          template,
          message: 'Could not connect to Resend API.',
        });
        return;
      }
    }

    // Provider 2: SMTP (loads nodemailer dynamically only when SMTP is configured)
    if (smtpHost && smtpUser && smtpPass) {
      const fromAddress = cleanEnv(process.env.EMAIL_FROM) || `COLLAB <${smtpUser}>`;
      try {
        const nodemailerMod = await import('nodemailer');
        const nodemailer = nodemailerMod.default ?? nodemailerMod;
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number.isFinite(smtpPort) ? smtpPort : 587,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });

        await transporter.sendMail({
          from: fromAddress,
          to: rawEmail,
          replyTo,
          subject,
          html,
          text,
        });

        recentRecipientSends.set(cooldownKey, now);
        sendJson(res, 200, {
          sent: true,
          configured: true,
          provider: 'smtp',
          template,
          message: `${templateLabel} sent via SMTP.`,
        });
        return;
      } catch (err) {
        const code = err && typeof err === 'object' && 'code' in err ? String(err.code ?? '') : '';
        const responseCode =
          err && typeof err === 'object' && 'responseCode' in err ? Number(err.responseCode) : 0;
        const hint =
          responseCode === 535 || code === 'EAUTH'
            ? 'Authentication failed — check SMTP_USER and use a 16-character App Password for SMTP_PASS.'
            : code === 'ECONNECTION' || code === 'ETIMEDOUT'
              ? `Could not connect to ${smtpHost}:${smtpPort}. Verify SMTP_HOST and SMTP_PORT.`
              : 'SMTP delivery failed. Verify SMTP credentials and EMAIL_FROM.';
        sendJson(res, 422, {
          sent: false,
          configured: true,
          provider: 'smtp',
          template,
          message: hint,
        });
        return;
      }
    }

    sendJson(res, 200, {
      sent: false,
      configured: false,
      template,
      message:
        'Email delivery is not configured yet. Add RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS to environment variables and redeploy.',
    });
  } catch {
    sendJson(res, 500, {
      sent: false,
      configured: true,
      message: 'Unexpected server error while sending email.',
    });
  }
}
