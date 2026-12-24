import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import messages from '@/messages/en.json';
import type { Translator } from '@/shared/i18n/translator';

interface Props {
  children: ReactNode;
}

function IntlWrapper({ children }: Props) {
  return (
    <NextIntlClientProvider locale="en" messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}

export function readTranslator(namespace: keyof typeof messages): Translator {
  return renderHook(() => useTranslations(namespace), { wrapper: IntlWrapper }).result.current;
}
