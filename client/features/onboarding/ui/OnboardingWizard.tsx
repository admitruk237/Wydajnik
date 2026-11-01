'use client';

import { useTranslations } from 'next-intl';
import { Card } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { useOnboardingWizard } from '../model/useOnboardingWizard';
import { EmploymentTypeStep } from './EmploymentTypeStep';
import { ZlecenieDefaultsStep } from './ZlecenieDefaultsStep';
import { UmowaQuickStep } from './UmowaQuickStep';
import { MeasureStep } from './MeasureStep';
import { PaymentStep } from './PaymentStep';
import { NightBonusStep } from './NightBonusStep';
import { HousingBonusStep } from './HousingBonusStep';
import { ThresholdsStep } from './ThresholdsStep';
import { WizardFooter } from './WizardFooter';

export function OnboardingWizard() {
  const t = useTranslations('onboarding');

  const {
    step,
    totalSteps,
    stage,
    submitting,
    employmentType,
    chooseEmploymentType,
    startDetailed,
    moreSettingsOpen,
    setMoreSettingsOpen,
    next,
    back,
    finish,
    form,
    contractForm,
    thresholdFields,
    addThreshold,
    removeThreshold,
    akordFields,
    addAkordThreshold,
    removeAkordThreshold,
    productivityMeasure,
    paymentType,
    nightBonusEnabled,
    housingBonusEnabled,
    thresholds,
  } = useOnboardingWizard();

  return (
    <Form {...form}>
      <div className="mx-auto flex max-w-2xl flex-col gap-4 py-4 animate-in fade-in slide-in-from-bottom-2 duration-200 ease-out sm:gap-6 sm:py-8">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('stepOf', { current: step, total: totalSteps })}
          </p>
        </div>

        <Card>
          <div
            key={stage}
            className="animate-in fade-in slide-in-from-right-3 duration-150 ease-out"
          >
            {stage === 'employmentType' && (
              <EmploymentTypeStep
                employmentType={employmentType}
                onEmploymentTypeChange={chooseEmploymentType}
              />
            )}

            {stage === 'umowaSalary' && (
              <Form {...contractForm}>
                <UmowaQuickStep
                  contractForm={contractForm}
                  akordFields={akordFields}
                  onAddAkordThreshold={addAkordThreshold}
                  onRemoveAkordThreshold={removeAkordThreshold}
                  moreSettingsOpen={moreSettingsOpen}
                  onMoreSettingsOpenChange={setMoreSettingsOpen}
                />
              </Form>
            )}

            {stage === 'zlecenieDefaults' && (
              <ZlecenieDefaultsStep
                productivityMeasure={productivityMeasure}
                paymentType={paymentType}
                nightBonusEnabled={nightBonusEnabled}
                housingBonusEnabled={housingBonusEnabled}
                thresholds={thresholds}
              />
            )}

            {stage === 'measure' && (
              <MeasureStep
                productivityMeasure={productivityMeasure}
                onProductivityMeasureChange={(v) =>
                  form.setValue('productivityMeasure', v, { shouldValidate: false })
                }
              />
            )}

            {stage === 'payment' && (
              <PaymentStep
                paymentType={paymentType}
                onPaymentTypeChange={(v) =>
                  form.setValue('paymentType', v, { shouldValidate: false })
                }
              />
            )}

            {stage === 'nightBonus' && (
              <NightBonusStep
                nightBonusEnabled={nightBonusEnabled}
                onNightBonusEnabledChange={(v) =>
                  form.setValue('nightBonusEnabled', v, { shouldValidate: false })
                }
                control={form.control}
              />
            )}

            {stage === 'housingBonus' && (
              <HousingBonusStep
                housingBonusEnabled={housingBonusEnabled}
                onHousingBonusEnabledChange={(v) =>
                  form.setValue('housingBonusEnabled', v, { shouldValidate: false })
                }
                control={form.control}
              />
            )}

            {stage === 'thresholds' && (
              <ThresholdsStep
                control={form.control}
                fields={thresholdFields}
                onAdd={addThreshold}
                onRemove={removeThreshold}
              />
            )}
          </div>

          <WizardFooter
            stage={stage}
            submitting={submitting}
            onBack={back}
            onNext={next}
            onFinish={finish}
            onStartDetailed={startDetailed}
          />
        </Card>
      </div>
    </Form>
  );
}
