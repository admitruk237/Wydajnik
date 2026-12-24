'use client';

import { useTranslations } from 'next-intl';
import { ContactForm } from '@/features/contact-form';

export function Contact() {
  const t = useTranslations('legal');

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('contactTitle')}</h1>
      <ContactForm />
    </div>
  );
}
