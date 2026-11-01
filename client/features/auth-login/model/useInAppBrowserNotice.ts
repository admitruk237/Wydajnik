import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { detectInAppBrowser, isAndroidUserAgent } from '@/shared/lib/detectInAppBrowser';
import { copyToClipboard } from '@/shared/lib/copyToClipboard';

function subscribeNever(): () => void {
  return () => undefined;
}

function getUserAgentSnapshot(): string {
  return navigator.userAgent;
}

function getServerUserAgentSnapshot(): string {
  return '';
}

function buildChromeIntentUrl(): string {
  const { protocol, host, pathname, search } = window.location;
  const scheme = protocol.replace(':', '');
  return `intent://${host}${pathname}${search}#Intent;scheme=${scheme};package=com.android.chrome;end`;
}

interface UseInAppBrowserNoticeResult {
  isInAppBrowser: boolean;
  chromeIntentUrl: string | null;
  handleCopyLink: () => void;
}

export function useInAppBrowserNotice(): UseInAppBrowserNoticeResult {
  const t = useTranslations('inAppBrowser');
  const userAgent = useSyncExternalStore(
    subscribeNever,
    getUserAgentSnapshot,
    getServerUserAgentSnapshot,
  );

  const isInAppBrowser = detectInAppBrowser(userAgent);
  const chromeIntentUrl =
    isInAppBrowser && isAndroidUserAgent(userAgent) ? buildChromeIntentUrl() : null;

  async function handleCopyLink(): Promise<void> {
    const copied = await copyToClipboard(window.location.href);
    if (copied) toast.success(t('linkCopied'));
  }

  return {
    isInAppBrowser,
    chromeIntentUrl,
    handleCopyLink: () => {
      void handleCopyLink();
    },
  };
}
