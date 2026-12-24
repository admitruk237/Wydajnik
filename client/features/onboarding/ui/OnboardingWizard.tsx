'use client';

import { useTranslations } from 'next-intl';
import { Card } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { isDetailedStage } from '../model/stage';
import { useOnboardingWizard } from '../model/useOnboardingWizard';
import { ContractSalaryStep } from './ContractSalaryStep';
import { DetailedSettingsStep } from './DetailedSettingsStep';
import { EmploymentTypeStep } from './EmploymentTypeStep';
import { SettingsSummaryStep } from './SettingsSummaryStep';
import { WizardFooter } from './WizardFooter';

export function OnboardingWizard() {
  const t = useTranslations('onboarding');
  const wizard = useOnboardingWizard();
  const { stage, form } = wizard;

  return (
    <Form {...form}>
      <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4 animate-in fade-in slide-in-from-bottom-2 duration-200 ease-out sm:gap-6 sm:py-8">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('stepOf', { current: wizard.step, total: wizard.totalSteps })}
          </p>
        </div>

        <Card>
          <div
            key={stage}
            className="animate-in fade-in slide-in-from-right-3 duration-150 ease-out"
          >
            {stage === 'employmentType' && (
              <EmploymentTypeStep
                employmentType={wizard.employmentType}
                onEmploymentTypeChange={wizard.chooseEmploymentType}
              />
            )}
            {stage === 'umowaSalary' && (
              <ContractSalaryStep
                form={wizard.contractForm}
                akordRows={wizard.akordRows}
                moreSettingsOpen={wizard.moreSettingsOpen}
                onMoreSettingsOpenChange={wizard.setMoreSettingsOpen}
              />
            )}
            {stage === 'zlecenieDefaults' && <SettingsSummaryStep control={form.control} />}
            {isDetailedStage(stage) && (
              <DetailedSettingsStep
                stage={stage}
                control={form.control}
                thresholdRows={wizard.thresholdRows}
              />
            )}
          </div>

          <WizardFooter
            stage={stage}
            submitting={wizard.submitting}
            onBack={wizard.back}
            onNext={wizard.next}
            onFinish={wizard.finish}
            onStartDetailed={wizard.startDetailed}
          />
        </Card>
      </div>
    </Form>
  );
}
