'use client';

import { useTranslations } from 'next-intl';
import type { CurrentUser } from '@/entities/user';
import { LanguageSwitcher } from '@/features/language-switch';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { useProfileForm } from '../model/useProfileForm';
import { AccountSection } from './AccountSection';
import { ContractSettingsFields } from './ContractSettingsFields';
import { CustomBonusesSection } from './CustomBonusesSection';
import { DangerZoneSection } from './DangerZoneSection';
import { EmploymentTypeToggle } from './EmploymentTypeToggle';
import { PaySettingsFields } from './PaySettingsFields';

interface Props {
  user: CurrentUser;
}

export function ProfileForm({ user }: Props) {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const profile = useProfileForm();
  const { form, contractForm, isContractEmployee } = profile;

  if (profile.isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {tCommon('loading')}
        </CardContent>
      </Card>
    );
  }

  const handleSubmit = isContractEmployee
    ? contractForm.handleSubmit(profile.onValidContract)
    : form.handleSubmit(profile.onValid);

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
        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>{t('settingsSection')}</CardTitle>
            </CardHeader>
            <EmploymentTypeToggle
              employmentType={profile.employmentType}
              onEmploymentTypeChange={profile.handleEmploymentTypeChange}
            />
            {isContractEmployee ? (
              <ContractSettingsFields form={contractForm} akordRows={profile.akordRows} />
            ) : (
              <PaySettingsFields control={form.control} thresholdRows={profile.thresholdRows} />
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

      {isContractEmployee && <CustomBonusesSection />}

      <DangerZoneSection />
    </div>
  );
}
