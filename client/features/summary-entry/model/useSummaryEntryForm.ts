import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useCreateSummaryEntryMutation } from '@/entities/entry';
import {
  createSummaryEntrySchema,
  type SummaryEntryFormInput,
  type SummaryEntryFormOutput,
} from './schema';

interface UseSummaryEntryFormResult {
  form: UseFormReturn<SummaryEntryFormInput, unknown, SummaryEntryFormOutput>;
  onValid: (data: SummaryEntryFormOutput) => Promise<void>;
}

export function useSummaryEntryForm(onSaved: () => void): UseSummaryEntryFormResult {
  const t = useTranslations('summaryEntry');
  const tv = useTranslations('validation');
  const createSummaryEntryMutation = useCreateSummaryEntryMutation();
  const schema = useMemo(() => createSummaryEntrySchema(tv), [tv]);
  const form = useForm<SummaryEntryFormInput, unknown, SummaryEntryFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: { totalValue: '', hoursWorked: '', nightHours: '', managerialHours: '' },
  });

  async function onValid(data: SummaryEntryFormOutput) {
    try {
      await createSummaryEntryMutation.mutateAsync(data);
      toast.success(t('saveSuccess'));
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  return { form, onValid };
}
