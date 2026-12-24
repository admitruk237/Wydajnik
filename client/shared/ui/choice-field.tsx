'use client';

import type { Control, FieldValues, Path } from 'react-hook-form';
import { FormField } from '@/shared/ui/form';
import { Label } from '@/shared/ui/label';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: Path<T>;
  label: string;
  options: readonly SegmentedOption<string>[];
  isLabelVisible?: boolean;
}

export function ChoiceField<T extends FieldValues, TOutput>({
  control,
  name,
  label,
  options,
  isLabelVisible = true,
}: Props<T, TOutput>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <div className="space-y-2">
          {isLabelVisible && <Label>{label}</Label>}
          <SegmentedControl
            label={label}
            options={options}
            value={String(field.value)}
            onChange={field.onChange}
          />
        </div>
      )}
    />
  );
}
