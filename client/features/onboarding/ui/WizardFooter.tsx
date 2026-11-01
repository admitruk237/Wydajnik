'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent } from '@/shared/ui/card';
import type { OnboardingStage } from '../model/stage';

interface Props {
  stage: OnboardingStage;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
  onStartDetailed: () => void;
}

export function WizardFooter({
  stage,
  submitting,
  onBack,
  onNext,
  onFinish,
  onStartDetailed,
}: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  if (stage === 'employmentType') return null;

  return (
    <CardContent className="flex flex-col-reverse gap-2 border-t pt-3 sm:flex-row sm:justify-between sm:pt-4">
      <Button variant="outline" onClick={onBack} disabled={submitting}>
        {tCommon('back')}
      </Button>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        {stage === 'zlecenieDefaults' && (
          <>
            <Button variant="outline" onClick={onStartDetailed} disabled={submitting}>
              {t('customizeButton')}
            </Button>
            <Button variant="hivis" onClick={onFinish} disabled={submitting}>
              {t('summaryStart')}
            </Button>
          </>
        )}
        {stage === 'umowaSalary' && (
          <Button variant="hivis" onClick={onFinish} disabled={submitting}>
            {t('startButton')}
          </Button>
        )}
        {stage === 'thresholds' && (
          <Button variant="hivis" onClick={onFinish} disabled={submitting}>
            {t('finishButton')}
          </Button>
        )}
        {(stage === 'measure' ||
          stage === 'payment' ||
          stage === 'nightBonus' ||
          stage === 'housingBonus') && <Button onClick={onNext}>{tCommon('continue')}</Button>}
      </div>
    </CardContent>
  );
}
