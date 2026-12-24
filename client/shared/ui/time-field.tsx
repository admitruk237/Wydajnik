'use client';

import type { Control, FieldValues, Path } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form';
import { TimeInput } from '@/shared/ui/time-input';

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: Path<T>;
  label: string;
  placeholder: string;
}

export function TimeField<T extends FieldValues, TOutput>({
  control,
  name,
  label,
  placeholder,
}: Props<T, TOutput>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field: { onChange, ...field } }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <TimeInput placeholder={placeholder} onValueChange={onChange} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
