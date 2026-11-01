const IN_APP_BROWSER_PATTERNS: RegExp[] = [
  /Instagram/i,
  /FBAN|FBAV|FB_IAB|FBIOS/,
  /Messenger/i,
  /BytedanceWebview|musical_ly|TikTok/i,
  /Snapchat/i,
  /LinkedInApp/i,
  /\bLine\//i,
  /Viber/i,
  /; wv\)/,
];

const ANDROID_PATTERN = /Android/i;

export function detectInAppBrowser(userAgent: string): boolean {
  return IN_APP_BROWSER_PATTERNS.some((pattern) => pattern.test(userAgent));
}

export function isAndroidUserAgent(userAgent: string): boolean {
  return ANDROID_PATTERN.test(userAgent);
}
