import { describe, it, expect } from 'vitest';
import { detectInAppBrowser, isAndroidUserAgent } from './detectInAppBrowser';

const INSTAGRAM_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21E219 Instagram 330.0.0.20.111';
const FACEBOOK_ANDROID =
  'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0.38.108;]';
const TIKTOK_ANDROID =
  'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview/d8a21c6';
const ANDROID_WEBVIEW =
  'Mozilla/5.0 (Linux; Android 13; SM-A546B Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const SAMSUNG_INTERNET =
  'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36';
const IOS_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const LINE_ANDROID =
  'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 Line/13.5.0';

describe('detectInAppBrowser', () => {
  it('detects Instagram on iOS', () => {
    expect(detectInAppBrowser(INSTAGRAM_IOS)).toBe(true);
  });

  it('detects the Facebook in-app browser on Android', () => {
    expect(detectInAppBrowser(FACEBOOK_ANDROID)).toBe(true);
  });

  it('detects TikTok', () => {
    expect(detectInAppBrowser(TIKTOK_ANDROID)).toBe(true);
  });

  it('detects Line', () => {
    expect(detectInAppBrowser(LINE_ANDROID)).toBe(true);
  });

  it('detects a generic Android WebView', () => {
    expect(detectInAppBrowser(ANDROID_WEBVIEW)).toBe(true);
  });

  it('does not flag Android Chrome', () => {
    expect(detectInAppBrowser(ANDROID_CHROME)).toBe(false);
  });

  it('does not flag Samsung Internet', () => {
    expect(detectInAppBrowser(SAMSUNG_INTERNET)).toBe(false);
  });

  it('does not flag iOS Safari', () => {
    expect(detectInAppBrowser(IOS_SAFARI)).toBe(false);
  });
});

describe('isAndroidUserAgent', () => {
  it('recognises Android and rejects iOS', () => {
    expect(isAndroidUserAgent(ANDROID_CHROME)).toBe(true);
    expect(isAndroidUserAgent(IOS_SAFARI)).toBe(false);
  });
});
