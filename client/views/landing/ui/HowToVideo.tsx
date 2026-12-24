'use client';

import { useLocale, useTranslations } from 'next-intl';
import { HOW_TO_VIDEO_DIRECTORY } from '../model/constants';
import { useHowToVideo } from '../model/useHowToVideo';

export function HowToVideo() {
  const t = useTranslations('landing');
  const locale = useLocale();
  const { videoRef } = useHowToVideo();
  const basePath = `${HOW_TO_VIDEO_DIRECTORY}/howto-${locale}`;

  return (
    <figure className="w-full">
      <video
        ref={videoRef}
        className="aspect-square w-full rounded-lg border bg-card"
        poster={`${basePath}.webp`}
        aria-label={t('howToVideoLabel')}
        muted
        loop
        playsInline
        controls
        preload="none"
      >
        <source src={`${basePath}.webm`} type="video/webm" />
        <source src={`${basePath}.mp4`} type="video/mp4" />
      </video>
      <figcaption className="mt-2 text-sm text-muted-foreground">
        {t('howToVideoCaption')}
      </figcaption>
    </figure>
  );
}
