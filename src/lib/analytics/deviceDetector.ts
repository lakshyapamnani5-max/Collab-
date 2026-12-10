import { DeviceType, VisitorEnvironment } from './types';

function detectBrowser(ua: string): string {
  if (/Instagram/i.test(ua)) return 'Instagram In-App';
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook In-App';
  if (/WhatsApp/i.test(ua)) return 'WhatsApp In-App';
  if (/LinkedInApp/i.test(ua)) return 'LinkedIn In-App';
  if (/Snapchat/i.test(ua)) return 'Snapchat In-App';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/EdgA?|Edge\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/Firefox|FxiOS/i.test(ua)) return 'Firefox';
  if (/DuckDuckGo/i.test(ua)) return 'DuckDuckGo';
  // Detect Brave if exposed on navigator
  if (
    typeof navigator !== 'undefined' &&
    'brave' in navigator &&
    Boolean((navigator as { brave?: unknown }).brave)
  ) {
    return 'Brave';
  }
  if (/CriOS|Chrome\//i.test(ua) && !/Edg|OPR/i.test(ua)) return 'Chrome';
  if (/Safari\//i.test(ua) && !/Chrome|CriOS|Android/i.test(ua)) return 'Safari';
  if (/Safari\//i.test(ua) && /iPhone|iPad|iPod/i.test(ua)) return 'Safari';
  return 'Other';
}

function detectOS(ua: string): string {
  const isIpadDesktopMode =
    typeof navigator !== 'undefined' &&
    navigator.platform === 'MacIntel' &&
    (navigator.maxTouchPoints ?? 0) > 1;

  if (/iPad/i.test(ua) || isIpadDesktopMode) return 'iPadOS';
  if (/iPhone|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Windows NT|Win64|Win32/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux|X11/i.test(ua)) return 'Linux';
  return 'Other';
}

function detectDeviceType(ua: string, os: string): DeviceType {
  if (os === 'iPadOS') return 'Tablet';
  if (/Tablet|PlayBook|Silk|Kindle/i.test(ua)) return 'Tablet';
  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return 'Tablet';
  if (/iPhone|iPod|Mobile|Windows Phone|BlackBerry|Opera Mini/i.test(ua)) {
    return 'Phone';
  }
  if (
    typeof window !== 'undefined' &&
    window.innerWidth > 0 &&
    window.innerWidth <= 640 &&
    (navigator.maxTouchPoints ?? 0) > 0
  ) {
    return 'Phone';
  }
  return 'Desktop';
}

function detectDeviceModel(ua: string, deviceType: DeviceType, os: string): string {
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (os === 'iPadOS' || /iPad/i.test(ua)) return 'iPad';
  if (/SM-[A-Z0-9]+|Samsung/i.test(ua)) return 'Samsung Galaxy';
  if (/Pixel\s?[0-9a-zA-Z]*/i.test(ua)) {
    const match = ua.match(/Pixel\s?[0-9a-zA-Z]*/i);
    return match ? match[0].trim().slice(0, 32) : 'Google Pixel';
  }
  if (/OnePlus|ONEPLUS|CPH2[456]|NE221/i.test(ua)) return 'OnePlus';
  if (/Redmi|Xiaomi|POCO|Mi\s[0-9]|220|230|240/i.test(ua) && /Android/i.test(ua)) {
    if (/POCO/i.test(ua)) return 'POCO';
    if (/Redmi/i.test(ua)) return 'Redmi';
    if (/Xiaomi/i.test(ua)) return 'Xiaomi';
  }
  if (/Nothing|A063|A065|A142/i.test(ua) && /Android/i.test(ua)) return 'Nothing Phone';
  if (/vivo|V2[0-4][0-9]{2}/i.test(ua) && /Android/i.test(ua)) return 'Vivo';
  if (/OPPO|CPH[0-9]{4}/i.test(ua) && /Android/i.test(ua)) return 'OPPO';
  if (/realme|RMX[0-9]{4}/i.test(ua) && /Android/i.test(ua)) return 'Realme';
  if (/moto\s|Motorola/i.test(ua)) return 'Motorola';
  if (/Huawei|HONOR/i.test(ua)) return 'Huawei / Honor';

  if (deviceType === 'Phone') {
    return os === 'Android' ? 'Android Phone' : 'Mobile Phone';
  }
  if (deviceType === 'Tablet') {
    return os === 'Android' ? 'Android Tablet' : 'Tablet';
  }
  if (os === 'macOS') return 'Mac';
  if (os === 'Windows') return 'Windows PC';
  if (os === 'ChromeOS') return 'Chromebook';
  if (os === 'Linux') return 'Linux PC';
  return 'Desktop';
}

function detectReferrer(rawReferrer: string, utmSource: string): string {
  const cleanUtm = utmSource.trim().toLowerCase();
  if (cleanUtm) {
    if (cleanUtm.includes('insta') || cleanUtm === 'ig') return 'Instagram';
    if (cleanUtm.includes('google')) return 'Google';
    if (cleanUtm.includes('twitter') || cleanUtm === 'x') return 'X / Twitter';
    if (cleanUtm.includes('linkedin')) return 'LinkedIn';
    if (cleanUtm.includes('whatsapp')) return 'WhatsApp';
    if (cleanUtm.includes('email') || cleanUtm.includes('mail')) return 'Email';
    return cleanUtm.slice(0, 40);
  }

  if (!rawReferrer) return 'Direct';

  try {
    const parsed = new URL(rawReferrer);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (typeof window !== 'undefined' && host === window.location.hostname.replace(/^www\./i, '').toLowerCase()) {
      return 'Direct';
    }
    if (host.includes('instagram.com') || host === 'l.instagram.com') return 'Instagram';
    if (host.includes('google.')) return 'Google';
    if (host.includes('t.co') || host.includes('twitter.com') || host.includes('x.com')) return 'X / Twitter';
    if (host.includes('linkedin.com') || host === 'lnkd.in') return 'LinkedIn';
    if (host.includes('facebook.com') || host.includes('fb.com') || host === 'l.facebook.com') return 'Facebook';
    if (host.includes('youtube.com') || host === 'youtu.be') return 'YouTube';
    if (host.includes('whatsapp.com')) return 'WhatsApp';
    if (host.includes('reddit.com')) return 'Reddit';
    if (host.includes('bing.com')) return 'Bing';
    return host.slice(0, 80) || 'Direct';
  } catch {
    return 'Direct';
  }
}

export function collectVisitorEnvironment(): VisitorEnvironment {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceType: 'Desktop',
      deviceModel: 'Desktop',
      browser: 'Other',
      os: 'Other',
      screen: '0x0',
      referrer: 'Direct',
      utmSource: '',
      timezone: 'UTC',
      language: 'en',
    };
  }

  const ua = navigator.userAgent || '';
  const os = detectOS(ua);
  const deviceType = detectDeviceType(ua, os);
  const deviceModel = detectDeviceModel(ua, deviceType, os);
  const browser = detectBrowser(ua);

  const screenWidth = Math.round(window.screen?.width || window.innerWidth || 0);
  const screenHeight = Math.round(window.screen?.height || window.innerHeight || 0);
  const screen = `${screenWidth}x${screenHeight}`.slice(0, 24);

  const params = new URLSearchParams(window.location.search);
  const utmSource = (params.get('utm_source') || '').replace(/[\r\n]/g, '').trim().slice(0, 48);
  const referrer = detectReferrer(document.referrer || '', utmSource);

  let timezone = 'UTC';
  try {
    timezone = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').slice(0, 64);
  } catch {
    timezone = 'UTC';
  }

  const language = (navigator.language || 'en').slice(0, 24);

  return {
    deviceType,
    deviceModel: deviceModel.slice(0, 48),
    browser: browser.slice(0, 36),
    os: os.slice(0, 36),
    screen,
    referrer: referrer.slice(0, 80),
    utmSource,
    timezone,
    language,
  };
}
