'use client';

import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { useOnboardingWizard } from '../model/useOnboardingWizard';
import { EmploymentTypeStep } from './EmploymentTypeStep';
import { MonthlySalaryStep } from './MonthlySalaryStep';
import { PersonalInfoStep } from './PersonalInfoStep';
import { AkordThresholdsStep } from './AkordThresholdsStep';
import { MeasureStep } from './MeasureStep';
import { PaymentStep } from './PaymentStep';
import { NightBonusStep } from './NightBonusStep';
import { HousingBonusStep } from './HousingBonusStep';
import { ThresholdsStep } from './ThresholdsStep';
import { PriorWorkStep } from './PriorWorkStep';
import { WizardFooter } from './WizardFooter';

export function OnboardingWizard() {
  const t = useTranslations('onboarding');

  const {
    step,
    totalSteps,
    submitting,
    employmentType,
    setEmploymentType,
    hasPriorWork,
    setHasPriorWork,
    next,
    back,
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
    onValid,
    onValidContract,
  } = useOnboardingWizard();

  function finish() {
    if (employmentType === 'zlecenie') {
      form.handleSubmit(onValid)();
    } else {
      contractForm.handleSubmit(onValidContract)();
    }
  }

  return (
    <Form {...form}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="mx-auto flex max-w-2xl flex-col gap-4 py-4 sm:gap-6 sm:py-8"
      >
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('stepOf', { current: step, total: totalSteps })}
          </p>
        </div>

        <Card>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {step === 1 && (
                <EmploymentTypeStep
                  employmentType={employmentType}
                  onEmploymentTypeChange={setEmploymentType}
                />
              )}

              <Form {...contractForm}>
                {employmentType === 'umowa_o_prace' && step === 2 && (
                  <MonthlySalaryStep control={contractForm.control} />
                )}
                {employmentType === 'umowa_o_prace' && step === 3 && (
                  <PersonalInfoStep contractForm={contractForm} />
                )}
                {employmentType === 'umowa_o_prace' && step === 4 && (
                  <AkordThresholdsStep
                    control={contractForm.control}
                    fields={akordFields}
                    onAdd={addAkordThreshold}
                    onRemove={removeAkordThreshold}
                  />
                )}
              </Form>

              {employmentType === 'zlecenie' && step === 2 && (
                <MeasureStep
                  productivityMeasure={productivityMeasure}
                  onProductivityMeasureChange={(v) =>
                    form.setValue('productivityMeasure', v, { shouldValidate: false })
                  }
                />
              )}

              {employmentType === 'zlecenie' && step === 3 && (
                <PaymentStep
                  paymentType={paymentType}
                  onPaymentTypeChange={(v) =>
                    form.setValue('paymentType', v, { shouldValidate: false })
                  }
                />
              )}

              {employmentType === 'zlecenie' && step === 4 && (
                <NightBonusStep
                  nightBonusEnabled={nightBonusEnabled}
                  onNightBonusEnabledChange={(v) =>
                    form.setValue('nightBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
              )}

              {employmentType === 'zlecenie' && step === 5 && (
                <HousingBonusStep
                  housingBonusEnabled={housingBonusEnabled}
                  onHousingBonusEnabledChange={(v) =>
                    form.setValue('housingBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
              )}

              {employmentType === 'zlecenie' && step === 6 && (
                <ThresholdsStep
                  control={form.control}
                  fields={thresholdFields}
                  onAdd={addThreshold}
                  onRemove={removeThreshold}
                />
              )}

              {step === totalSteps && (
                <PriorWorkStep
                  hasPriorWork={hasPriorWork}
                  onHasPriorWorkChange={setHasPriorWork}
                  productivityMeasure={
                    employmentType === 'zlecenie' ? productivityMeasure : 'points'
                  }
                  onSaved={finish}
                />
              )}
            </motion.div>
          </AnimatePresence>

          <WizardFooter
            step={step}
            totalSteps={totalSteps}
            hasPriorWork={hasPriorWork}
            submitting={submitting}
            onBack={back}
            onNext={next}
            onFinish={finish}
          />
        </Card>
      </motion.div>
    </Form>
  );
}
