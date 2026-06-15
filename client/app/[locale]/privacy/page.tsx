import { getTranslations, setRequestLocale } from 'next-intl/server';

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('legal');

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('privacyTitle')}</h1>
      <p>{t('privacyIntro')}</p>

      <h2 className="text-lg font-semibold">{t('dataCollected')}</h2>
      <p>{t('dataCollectedList')}</p>

      <p>{t('noSelling')}</p>
      <p>{t('deleteAnytime')}</p>
      <p>{t('futurePricing')}</p>
      <p>{t('gdpr')}</p>
      <p>{t('contact')}</p>

      <p className="text-sm text-muted-foreground">{t('lastUpdated')}</p>
    </div>
  );
}
