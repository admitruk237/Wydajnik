import { detectInAppBrowser } from '@/shared/lib/detectInAppBrowser';
import {
  IOS_DEVICE_PATTERN,
  IOS_NON_SAFARI_PATTERN,
  IPADOS_DESKTOP_PLATFORM,
  IPADOS_MIN_TOUCH_POINTS,
} from './constants';
import type { InstallEnvironment, InstallEnvironmentInput } from './types';

function isIosDevice({ userAgent, platform, maxTouchPoints }: InstallEnvironmentInput): boolean {
  const isIpadOs = platform === IPADOS_DESKTOP_PLATFORM && maxTouchPoints > IPADOS_MIN_TOUCH_POINTS;
  return IOS_DEVICE_PATTERN.test(userAgent) || isIpadOs;
}

export function detectInstallEnvironment(input: InstallEnvironmentInput): InstallEnvironment {
  if (input.isStandalone) return 'standalone';
  if (detectInAppBrowser(input.userAgent)) return 'in-app-browser';
  if (isIosDevice(input)) {
    return IOS_NON_SAFARI_PATTERN.test(input.userAgent) ? 'ios-other-browser' : 'ios-safari';
  }
  return 'other';
}
