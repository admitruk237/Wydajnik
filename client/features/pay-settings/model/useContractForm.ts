import { useMemo } from 'react';
import { useFieldArray, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { EMPTY_CONTRACT_FORM, MAX_THRESHOLDS } from './constants';
import { createContractSchema, type ContractFormInput, type ContractFormOutput } from './schema';
import { nextThresholdRow, type ThresholdRows } from './thresholdRows';

interface UseContractFormOptions {
  defaultValues?: ContractFormInput;
  values?: ContractFormInput;
  keepTypedValues?: boolean;
}

interface UseContractFormResult {
  form: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  thresholdRows: ThresholdRows;
}

export function useContractForm({
  defaultValues = EMPTY_CONTRACT_FORM,
  values,
  keepTypedValues = false,
}: UseContractFormOptions): UseContractFormResult {
  const tv = useTranslations('validation');
  const schema = useMemo(() => createContractSchema(tv), [tv]);
  const form = useForm<ContractFormInput, unknown, ContractFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues,
    values,
    resetOptions: { keepDirtyValues: keepTypedValues },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'akordThresholds',
  });

  function addRow() {
    const rows = form.getValues('akordThresholds');
    if (rows.length >= MAX_THRESHOLDS) return;
    append(nextThresholdRow(rows, () => 0));
  }

  return { form, thresholdRows: { fields, addRow, removeRow: (index) => remove(index) } };
}
