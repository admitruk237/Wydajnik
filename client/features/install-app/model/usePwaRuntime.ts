import { useEffect } from 'react';
import { startInstallPromptCapture } from './installPromptStore';
import { SERVICE_WORKER_SCOPE, SERVICE_WORKER_URL } from './constants';

export function usePwaRuntime(): void {
  useEffect(() => startInstallPromptCapture(), []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: SERVICE_WORKER_SCOPE, updateViaCache: 'none' })
      .catch(() => undefined);
  }, []);
}
