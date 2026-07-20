'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent } from '@/shared/ui/card';

interface Props {
  step: number;
  totalSteps: number;
  hasPriorWork: boolean | null;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
}

export function WizardFooter({
  step,
  totalSteps,
  hasPriorWork,
  submitting,
  onBack,
  onNext,
  onFinish,
}: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <CardContent className="flex justify-between border-t pt-3 sm:pt-4">
      <Button variant="outline" onClick={onBack} disabled={step === 1}>
        {tCommon('back')}
      </Button>
      {step < totalSteps ? (
        <Button onClick={onNext}>{tCommon('continue')}</Button>
      ) : hasPriorWork ? null : (
        <Button onClick={onFinish} disabled={submitting}>
          {t('finishButton')}
        </Button>
      )}
    </CardContent>
  );
}
