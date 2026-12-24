'use client';

import type { Control, FieldValues, Path } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel } from '@/shared/ui/form';
import { Switch } from '@/shared/ui/switch';

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: Path<T>;
  label: string;
}

export function SwitchField<T extends FieldValues, TOutput>({
  control,
  name,
  label,
}: Props<T, TOutput>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur, ref } }) => (
        <FormItem className="flex items-center justify-between gap-4 space-y-0">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Switch
              ref={ref}
              name={name}
              checked={Boolean(value)}
              onCheckedChange={onChange}
              onBlur={onBlur}
            />
          </FormControl>
        </FormItem>
      )}
    />
  );
}
