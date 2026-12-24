'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { API_URL } from '@/shared/api/client';
import { useInAppBrowserNotice } from '../model/useInAppBrowserNotice';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.89c2.27-2.09 3.58-5.17 3.58-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.89-3a7.41 7.41 0 0 1-11.02-3.89H1.03v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.04 14.2a7.2 7.2 0 0 1 0-4.4V6.71H1.03a12 12 0 0 0 0 10.58l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.35.61 4.6 1.79l3.45-3.45C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.03 6.71l4.01 3.09A7.16 7.16 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

export function OAuthButtons() {
  const t = useTranslations('landing');
  const tNotice = useTranslations('inAppBrowser');
  const { isInAppBrowser, chromeIntentUrl, handleCopyLink } = useInAppBrowserNotice();

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs uppercase text-muted-foreground">{t('orContinueWith')}</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      {isInAppBrowser ? (
        <div className="space-y-2 rounded-md bg-secondary p-3">
          <p className="text-sm text-muted-foreground">{tNotice('notice')}</p>
          <Button variant="outline" className="w-full" onClick={handleCopyLink}>
            {tNotice('copyLink')}
          </Button>
          {chromeIntentUrl && (
            <Button asChild variant="outline" className="w-full">
              <a href={chromeIntentUrl}>{tNotice('openInChrome')}</a>
            </Button>
          )}
        </div>
      ) : (
        <Button asChild variant="outline" className="w-full">
          <a href={`${API_URL}/auth/google`}>
            <GoogleIcon />
            {t('googleButton')}
          </a>
        </Button>
      )}
    </div>
  );
}
