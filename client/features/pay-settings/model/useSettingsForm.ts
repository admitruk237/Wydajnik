import { useMemo } from 'react';
import { useFieldArray, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { EMPTY_SETTINGS_FORM, FALLBACK_THRESHOLD_RATE, MAX_THRESHOLDS } from './constants';
import { createSettingsSchema, type SettingsFormInput, type SettingsFormOutput } from './schema';
import { nextThresholdRow, type ThresholdRows } from './thresholdRows';

interface UseSettingsFormOptions {
  defaultValues?: SettingsFormInput;
  values?: SettingsFormInput;
}

interface UseSettingsFormResult {
  form: UseFormReturn<SettingsFormInput, unknown, SettingsFormOutput>;
  thresholdRows: ThresholdRows;
}

export function useSettingsForm({
  defaultValues = EMPTY_SETTINGS_FORM,
  values,
}: UseSettingsFormOptions): UseSettingsFormResult {
  const tv = useTranslations('validation');
  const schema = useMemo(() => createSettingsSchema(tv), [tv]);
  const form = useForm<SettingsFormInput, unknown, SettingsFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues,
    values,
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'thresholds' });

  function addRow() {
    const rows = form.getValues('thresholds');
    if (rows.length >= MAX_THRESHOLDS) return;
    append(nextThresholdRow(rows, (lastRate) => (lastRate ?? FALLBACK_THRESHOLD_RATE) + 1));
  }

  return { form, thresholdRows: { fields, addRow, removeRow: (index) => remove(index) } };
}
