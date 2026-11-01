'use client';

import { Trash2 } from 'lucide-react';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';

interface CellProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  step: string;
}

function ThresholdNumberCell<T extends FieldValues>({ control, name, step }: CellProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="min-w-0 space-y-0">
          <FormControl>
            <Input
              type="number"
              step={step}
              className="px-2"
              {...field}
              value={(field.value as string | undefined) ?? ''}
              onChange={(e) => field.onChange(e.target.value)}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface Props<T extends FieldValues> {
  control: Control<T>;
  name: string;
  fields: { id: string }[];
  rateStep?: string;
  onRemove: (index: number) => void;
  onAdd: () => void;
  canAddMore: boolean;
  levelLabel: string;
  minLabel: string;
  maxLabel: string;
  rateLabel: string;
  addLabel: string;
  maxReachedLabel: string;
  deleteLabel: string;
}

export function ThresholdsFieldArray<T extends FieldValues>({
  control,
  name,
  fields,
  rateStep = '0.01',
  onRemove,
  onAdd,
  canAddMore,
  levelLabel,
  minLabel,
  maxLabel,
  rateLabel,
  addLabel,
  maxReachedLabel,
  deleteLabel,
}: Props<T>) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[3rem_1fr_1fr_1fr_2rem] items-end gap-1.5 text-xs leading-tight font-medium text-muted-foreground sm:gap-2">
        <span className="break-words">{levelLabel}</span>
        <span className="break-words">{minLabel}</span>
        <span className="break-words">{maxLabel}</span>
        <span className="break-words">{rateLabel}</span>
        <span />
      </div>
      {fields.map((field, index) => (
        <div key={field.id} className="space-y-1">
          <div className="grid grid-cols-[3rem_1fr_1fr_1fr_2rem] items-start gap-1.5 sm:gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-sm font-medium">
              {index + 1}
            </span>
            <ThresholdNumberCell
              control={control}
              name={`${name}.${index}.minValue` as Path<T>}
              step="0.01"
            />
            <ThresholdNumberCell
              control={control}
              name={`${name}.${index}.maxValue` as Path<T>}
              step="0.01"
            />
            <ThresholdNumberCell
              control={control}
              name={`${name}.${index}.rate` as Path<T>}
              step={rateStep}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label={deleteLabel}
              onClick={() => onRemove(index)}
              disabled={fields.length <= 1}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
      {canAddMore ? (
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          {addLabel}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{maxReachedLabel}</p>
      )}
    </div>
  );
}
