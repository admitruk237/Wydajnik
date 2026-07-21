'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import type { ContractFormInput, ContractFormOutput } from '@/features/onboarding';

interface Props {
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
}

export function PersonalInfoField({ contractForm }: Props) {
  const tOnboarding = useTranslations('onboarding');

  return (
    <>
      <div className="flex items-center justify-between">
        <Label htmlFor="profile-is-under-26">{tOnboarding('isUnder26Label')}</Label>
        <Switch
          id="profile-is-under-26"
          checked={contractForm.watch('isUnder26')}
          onCheckedChange={(v) =>
            contractForm.setValue('isUnder26', v, { shouldValidate: false })
          }
        />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="profile-ppk-enabled">{tOnboarding('ppkEnabledLabel')}</Label>
        <Switch
          id="profile-ppk-enabled"
          checked={contractForm.watch('ppkEnabled')}
          onCheckedChange={(v) =>
            contractForm.setValue('ppkEnabled', v, { shouldValidate: false })
          }
        />
      </div>
    </>
  );
}
