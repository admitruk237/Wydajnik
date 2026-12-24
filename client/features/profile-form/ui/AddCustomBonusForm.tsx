'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Form } from '@/shared/ui/form';
import { NumberField } from '@/shared/ui/number-field';
import { TextField } from '@/shared/ui/text-field';
import { useCustomBonusForm } from '../model/useCustomBonusForm';

interface Props {
  isAdding: boolean;
  onAdd: (name: string, amount: number) => Promise<void>;
}

export function AddCustomBonusForm({ isAdding, onAdd }: Props) {
  const t = useTranslations('profile');
  const { form, onValid } = useCustomBonusForm(onAdd);

  return (
    <Form {...form}>
      <form className="flex items-end gap-2 border-t pt-3" onSubmit={form.handleSubmit(onValid)}>
        <TextField
          control={form.control}
          name="name"
          label={t('customBonusNameLabel')}
          className="flex-1 space-y-1"
        />
        <NumberField
          control={form.control}
          name="amount"
          label={t('customBonusAmountLabel')}
          className="w-28 space-y-1"
        />
        <Button type="submit" disabled={isAdding}>
          {t('addBonusButton')}
        </Button>
      </form>
    </Form>
  );
}
