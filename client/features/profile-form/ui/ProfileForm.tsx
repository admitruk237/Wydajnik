'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { Button } from '@/shared/ui/button';
import { LanguageSwitcher } from '@/features/language-switch';
import type { CurrentUser } from '@/entities/user';
import { CustomBonusesSection } from './CustomBonusesSection';
import { AccountSection } from './AccountSection';
import { EmploymentTypeToggle } from './EmploymentTypeToggle';
import { MeasureField } from './MeasureField';
import { PaymentField } from './PaymentField';
import { NightBonusField } from './NightBonusField';
import { HousingBonusField } from './HousingBonusField';
import { AgencyLeaveField } from './AgencyLeaveField';
import { ThresholdsField } from './ThresholdsField';
import { SalaryFields } from './SalaryFields';
import { PersonalInfoField } from './PersonalInfoField';
import { AkordThresholdsField } from './AkordThresholdsField';
import { DangerZoneSection } from './DangerZoneSection';
import { useProfileForm } from '../model/useProfileForm';

interface Props {
  user: CurrentUser;
}

export function ProfileForm({ user }: Props) {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');

  const {
    isLoading,
    employmentType,
    handleEmploymentTypeChange,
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
    agencyPaysVacation,
    agencyPaysSickLeave,
    onValid,
    onValidContract,
  } = useProfileForm();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {tCommon('loading')}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <AccountSection user={user} />

      <Card>
        <CardHeader>
          <CardTitle>{t('languageSection')}</CardTitle>
        </CardHeader>
        <CardContent>
          <LanguageSwitcher />
        </CardContent>
      </Card>

      <Form {...form}>
        <form
          onSubmit={
            employmentType === 'umowa_o_prace'
              ? contractForm.handleSubmit(onValidContract)
              : form.handleSubmit(onValid)
          }
        >
          <Card>
            <CardHeader>
              <CardTitle>{t('settingsSection')}</CardTitle>
            </CardHeader>

            <EmploymentTypeToggle
              employmentType={employmentType}
              onEmploymentTypeChange={handleEmploymentTypeChange}
            />

            {employmentType !== 'umowa_o_prace' ? (
              <CardContent className="space-y-4 sm:space-y-6">
                <MeasureField
                  productivityMeasure={productivityMeasure}
                  onProductivityMeasureChange={(v) =>
                    form.setValue('productivityMeasure', v, { shouldValidate: false })
                  }
                />
                <PaymentField
                  paymentType={paymentType}
                  onPaymentTypeChange={(v) =>
                    form.setValue('paymentType', v, { shouldValidate: false })
                  }
                />
                <NightBonusField
                  nightBonusEnabled={nightBonusEnabled}
                  onNightBonusEnabledChange={(v) =>
                    form.setValue('nightBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
                <HousingBonusField
                  housingBonusEnabled={housingBonusEnabled}
                  onHousingBonusEnabledChange={(v) =>
                    form.setValue('housingBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
                <AgencyLeaveField
                  agencyPaysVacation={agencyPaysVacation}
                  agencyPaysSickLeave={agencyPaysSickLeave}
                  onAgencyPaysVacationChange={(v) =>
                    form.setValue('agencyPaysVacation', v, { shouldValidate: false })
                  }
                  onAgencyPaysSickLeaveChange={(v) =>
                    form.setValue('agencyPaysSickLeave', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
                <ThresholdsField
                  control={form.control}
                  fields={thresholdFields}
                  onAdd={addThreshold}
                  onRemove={removeThreshold}
                />
              </CardContent>
            ) : (
              <Form {...contractForm}>
                <CardContent className="space-y-4 sm:space-y-6">
                  <SalaryFields control={contractForm.control} />
                  <PersonalInfoField contractForm={contractForm} />
                  <AkordThresholdsField
                    control={contractForm.control}
                    fields={akordFields}
                    onAdd={addAkordThreshold}
                    onRemove={removeAkordThreshold}
                  />
                </CardContent>
              </Form>
            )}

            <CardContent className="border-t pt-3 sm:pt-4">
              <Button
                type="submit"
                disabled={form.formState.isSubmitting || contractForm.formState.isSubmitting}
              >
                {t('saveButton')}
              </Button>
            </CardContent>
          </Card>
        </form>
      </Form>

      {employmentType === 'umowa_o_prace' && <CustomBonusesSection />}

      <DangerZoneSection />
    </div>
  );
}
