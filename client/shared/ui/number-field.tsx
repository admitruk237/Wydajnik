'use client';

import type { Control, FieldValues, Path } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form';
import { Input } from '@/shared/ui/input';

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: Path<T>;
  label: string;
  hint?: string;
  step?: string;
  className?: string;
}

export function NumberField<T extends FieldValues, TOutput>({
  control,
  name,
  label,
  hint,
  step = '0.01',
  className,
}: Props<T, TOutput>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          <FormControl>
            <Input type="number" inputMode="decimal" step={step} min="0" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
