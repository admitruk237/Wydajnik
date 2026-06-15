import { getTranslations, setRequestLocale } from 'next-intl/server';

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('legal');

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('termsTitle')}</h1>
      <p>{t('termsIntro')}</p>
      <p>{t('termsUsage')}</p>
      <p>{t('termsAccounts')}</p>
      <p>{t('termsLiability')}</p>

      <p className="text-sm text-muted-foreground">{t('lastUpdated')}</p>
    </div>
  );
}
