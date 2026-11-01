import { useState, useSyncExternalStore } from 'react';
import { detectInstallEnvironment } from './detectInstallEnvironment';
import {
  clearInstallPromptEvent,
  getInstallPromptSnapshot,
  subscribeInstallPrompt,
} from './installPromptStore';
import { STANDALONE_DISPLAY_MODE_QUERY } from './constants';
import type { InstallEnvironment, InstallMode } from './types';

interface IosNavigator extends Navigator {
  standalone?: boolean;
}

function subscribeDisplayMode(listener: () => void): () => void {
  const query = window.matchMedia(STANDALONE_DISPLAY_MODE_QUERY);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

function getEnvironmentSnapshot(): InstallEnvironment {
  const isStandalone =
    window.matchMedia(STANDALONE_DISPLAY_MODE_QUERY).matches ||
    (navigator as IosNavigator).standalone === true;
  return detectInstallEnvironment({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    isStandalone,
  });
}

function getServerEnvironmentSnapshot(): InstallEnvironment {
  return 'server';
}

interface UseInstallAppResult {
  mode: InstallMode;
  isNonSafariIos: boolean;
  isIosDialogOpen: boolean;
  handleInstallClick: () => void;
  handleIosDialogOpenChange: (open: boolean) => void;
}

function resolveInstallMode(
  environment: InstallEnvironment,
  hasPromptEvent: boolean,
  isInstalled: boolean,
): InstallMode {
  const isBlocked =
    environment === 'server' ||
    environment === 'standalone' ||
    environment === 'in-app-browser' ||
    isInstalled;
  if (isBlocked) return 'hidden';
  if (hasPromptEvent) return 'prompt';
  if (environment === 'ios-safari' || environment === 'ios-other-browser') return 'ios';
  return 'hidden';
}

export function useInstallApp(): UseInstallAppResult {
  const environment = useSyncExternalStore(
    subscribeDisplayMode,
    getEnvironmentSnapshot,
    getServerEnvironmentSnapshot,
  );
  const { promptEvent, isInstalled } = useSyncExternalStore(
    subscribeInstallPrompt,
    getInstallPromptSnapshot,
    getInstallPromptSnapshot,
  );
  const [isIosDialogOpen, setIsIosDialogOpen] = useState<boolean>(false);

  const mode = resolveInstallMode(environment, promptEvent !== null, isInstalled);

  function handleInstallClick(): void {
    if (mode === 'ios') {
      setIsIosDialogOpen(true);
      return;
    }
    if (!promptEvent) return;
    clearInstallPromptEvent();
    void promptEvent.prompt();
  }

  function handleIosDialogOpenChange(open: boolean): void {
    setIsIosDialogOpen(open);
  }

  return {
    mode,
    isNonSafariIos: environment === 'ios-other-browser',
    isIosDialogOpen,
    handleInstallClick,
    handleIosDialogOpenChange,
  };
}
