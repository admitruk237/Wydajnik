'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { EntryForm, defaultDate } from '@/components/entry-form';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';
import { getSettings } from '@/lib/api/settings';
import type { ProductivityMeasure } from '@/lib/types';

function LogPageContent() {
  const t = useTranslations('log');
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [productivityMeasure, setProductivityMeasure] =
    useState<ProductivityMeasure | null>(null);

  const date = searchParams.get('date') ?? defaultDate();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (!user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!authLoading && user?.onboardingCompleted) {
      getSettings().then((settings) =>
        setProductivityMeasure(settings.productivityMeasure),
      );
    }
  }, [authLoading, user]);

  if (authLoading || !user || !user.onboardingCompleted || !productivityMeasure) {
    return null;
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <EntryForm date={date} productivityMeasure={productivityMeasure} />
    </div>
  );
}

export default function LogPage() {
  return (
    <Suspense fallback={null}>
      <LogPageContent />
    </Suspense>
  );
}
