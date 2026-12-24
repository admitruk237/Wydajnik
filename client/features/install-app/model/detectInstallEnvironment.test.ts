import { describe, it, expect } from 'vitest';
import { detectInstallEnvironment } from './detectInstallEnvironment';
import type { InstallEnvironment } from './types';

const IOS_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const IOS_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0.0.0 Mobile/15E148 Safari/604.1';
const IPADOS_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const INSTAGRAM_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21E219 Instagram 330.0.0.20.111';

interface Overrides {
  platform?: string;
  maxTouchPoints?: number;
  isStandalone?: boolean;
}

function environmentFor(userAgent: string, overrides: Overrides = {}): InstallEnvironment {
  return detectInstallEnvironment({
    userAgent,
    platform: overrides.platform ?? '',
    maxTouchPoints: overrides.maxTouchPoints ?? 0,
    isStandalone: overrides.isStandalone ?? false,
  });
}

describe('detectInstallEnvironment', () => {
  it('reports standalone before anything else', () => {
    expect(environmentFor(IOS_SAFARI, { isStandalone: true })).toBe('standalone');
  });

  it('reports in-app browsers', () => {
    expect(environmentFor(INSTAGRAM_IOS)).toBe('in-app-browser');
  });

  it('reports iOS Safari', () => {
    expect(environmentFor(IOS_SAFARI)).toBe('ios-safari');
  });

  it('reports other iOS browsers', () => {
    expect(environmentFor(IOS_CHROME)).toBe('ios-other-browser');
  });

  it('treats iPadOS in desktop mode as iOS', () => {
    expect(environmentFor(IPADOS_SAFARI, { platform: 'MacIntel', maxTouchPoints: 5 })).toBe(
      'ios-safari'
    );
  });

  it('does not treat a real Mac as iOS', () => {
    expect(environmentFor(IPADOS_SAFARI, { platform: 'MacIntel', maxTouchPoints: 0 })).toBe(
      'other'
    );
  });

  it('reports Android Chrome as other', () => {
    expect(environmentFor(ANDROID_CHROME)).toBe('other');
  });
});
