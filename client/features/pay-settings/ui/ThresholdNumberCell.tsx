'use client';

import type { Control, FieldValues, Path } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import { Input } from '@/shared/ui/input';

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: Path<T>;
  label: string;
  step: string;
}

export function ThresholdNumberCell<T extends FieldValues, TOutput>({
  control,
  name,
  label,
  step,
}: Props<T, TOutput>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="min-w-0 space-y-0">
          <FormControl>
            <Input type="number" step={step} className="px-2" aria-label={label} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
