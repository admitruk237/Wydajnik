import { useTranslations } from 'next-intl';
import { LegalDocument } from './LegalDocument';

export function PrivacyPolicy() {
  const t = useTranslations('legal');

  return (
    <LegalDocument title={t('privacyTitle')}>
      <p>{t('privacyIntro')}</p>
      <h2 className="text-lg font-semibold">{t('dataCollected')}</h2>
      <p>{t('dataCollectedList')}</p>
      <p>{t('noSelling')}</p>
      <p>{t('deleteAnytime')}</p>
      <p>{t('futurePricing')}</p>
      <p>{t('gdpr')}</p>
      <p>{t('contact')}</p>
    </LegalDocument>
  );
}
