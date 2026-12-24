import { activateLocale, type LocaleParams } from '@/shared/i18n/activateLocale';
import { PrivacyPolicy } from '@/views/legal';

export default async function PrivacyPage({ params }: LocaleParams) {
  await activateLocale(params);

  return <PrivacyPolicy />;
}
