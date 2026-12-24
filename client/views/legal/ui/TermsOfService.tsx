import { useTranslations } from 'next-intl';
import { LegalDocument } from './LegalDocument';

export function TermsOfService() {
  const t = useTranslations('legal');

  return (
    <LegalDocument title={t('termsTitle')}>
      <p>{t('termsIntro')}</p>
      <p>{t('termsUsage')}</p>
      <p>{t('termsAccounts')}</p>
      <p>{t('termsLiability')}</p>
    </LegalDocument>
  );
}
