import type { BeforeInstallPromptEvent, InstallPromptState } from './types';

let snapshot: InstallPromptState = { promptEvent: null, isInstalled: false };
const listeners = new Set<() => void>();

function publish(next: InstallPromptState): void {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export function subscribeInstallPrompt(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getInstallPromptSnapshot(): InstallPromptState {
  return snapshot;
}

export function clearInstallPromptEvent(): void {
  publish({ ...snapshot, promptEvent: null });
}

export function startInstallPromptCapture(): () => void {
  function handleBeforeInstallPrompt(event: Event): void {
    event.preventDefault();
    publish({ ...snapshot, promptEvent: event as BeforeInstallPromptEvent });
  }

  function handleAppInstalled(): void {
    publish({ promptEvent: null, isInstalled: true });
  }

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  return () => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', handleAppInstalled);
  };
}
