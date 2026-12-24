import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { detectInAppBrowser, isAndroidUserAgent } from '@/shared/lib/detectInAppBrowser';
import { useClientValue } from '@/shared/hooks/useClientValue';
import { copyToClipboard } from '@/shared/lib/copyToClipboard';

function readUserAgent(): string {
  return navigator.userAgent;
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
  const userAgent = useClientValue(readUserAgent, '');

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
