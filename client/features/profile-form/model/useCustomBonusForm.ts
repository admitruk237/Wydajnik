import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  createCustomBonusSchema,
  type CustomBonusFormInput,
  type CustomBonusFormOutput,
} from './schema';

const EMPTY_BONUS: CustomBonusFormInput = { name: '', amount: '' };

interface UseCustomBonusFormResult {
  form: UseFormReturn<CustomBonusFormInput, unknown, CustomBonusFormOutput>;
  onValid: (data: CustomBonusFormOutput) => Promise<void>;
}

export function useCustomBonusForm(
  onAdd: (name: string, amount: number) => Promise<void>
): UseCustomBonusFormResult {
  const tCommon = useTranslations('common');
  const tv = useTranslations('validation');
  const schema = useMemo(() => createCustomBonusSchema(tv), [tv]);
  const form = useForm<CustomBonusFormInput, unknown, CustomBonusFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: EMPTY_BONUS,
  });

  async function onValid({ name, amount }: CustomBonusFormOutput) {
    try {
      await onAdd(name, amount);
      form.reset(EMPTY_BONUS);
    } catch {
      toast.error(tCommon('error'));
    }
  }

  return { form, onValid };
}
