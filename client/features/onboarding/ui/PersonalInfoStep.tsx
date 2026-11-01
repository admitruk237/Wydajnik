'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { ContractFormInput, ContractFormOutput } from '../model/schema';

interface Props {
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
}

export function PersonalInfoStep({ contractForm }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('personalInfoTitle')}</CardTitle>
        <CardDescription>{t('personalInfoDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between">
          <Label htmlFor="is-under-26">{t('isUnder26Label')}</Label>
          <Switch
            id="is-under-26"
            checked={contractForm.watch('isUnder26')}
            onCheckedChange={(v) =>
              contractForm.setValue('isUnder26', v, { shouldValidate: false })
            }
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="ppk-enabled">{t('ppkEnabledLabel')}</Label>
          <Switch
            id="ppk-enabled"
            checked={contractForm.watch('ppkEnabled')}
            onCheckedChange={(v) =>
              contractForm.setValue('ppkEnabled', v, { shouldValidate: false })
            }
          />
        </div>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="elevated-tax-costs">{t('elevatedTaxCostsLabel')}</Label>
          <Switch
            id="elevated-tax-costs"
            checked={contractForm.watch('elevatedTaxCosts')}
            onCheckedChange={(v) =>
              contractForm.setValue('elevatedTaxCosts', v, { shouldValidate: false })
            }
          />
        </div>
      </CardContent>
    </>
  );
}
