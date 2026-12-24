import { activateLocale, type LocaleParams } from '@/shared/i18n/activateLocale';
import { TermsOfService } from '@/views/legal';

export default async function TermsPage({ params }: LocaleParams) {
  await activateLocale(params);

  return <TermsOfService />;
}
