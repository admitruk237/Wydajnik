'use client';

import { Trash2 } from 'lucide-react';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { ThresholdNumberCell } from './ThresholdNumberCell';

const VALUE_STEP = '0.01';

interface ThresholdLabels {
  level: string;
  min: string;
  max: string;
  rate: string;
  add: string;
  maxReached: string;
  remove: string;
}

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: string;
  fields: { id: string }[];
  rateStep?: string;
  canAddMore: boolean;
  labels: ThresholdLabels;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function ThresholdsFieldArray<T extends FieldValues, TOutput>({
  control,
  name,
  fields,
  rateStep = VALUE_STEP,
  canAddMore,
  labels,
  onAdd,
  onRemove,
}: Props<T, TOutput>) {
  const columns = [
    { key: 'minValue', label: labels.min, step: VALUE_STEP },
    { key: 'maxValue', label: labels.max, step: VALUE_STEP },
    { key: 'rate', label: labels.rate, step: rateStep },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[3rem_1fr_1fr_1fr_2rem] items-end gap-1.5 text-xs leading-tight font-medium text-muted-foreground sm:gap-2">
        <span className="break-words">{labels.level}</span>
        {columns.map((column) => (
          <span key={column.key} className="break-words">
            {column.label}
          </span>
        ))}
      </div>
      {fields.map((field, index) => (
        <div
          key={field.id}
          className="grid grid-cols-[3rem_1fr_1fr_1fr_2rem] items-start gap-1.5 sm:gap-2"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-sm font-medium">
            {index + 1}
          </span>
          {columns.map((column) => (
            <ThresholdNumberCell
              key={column.key}
              control={control}
              name={`${name}.${index}.${column.key}` as Path<T>}
              label={column.label}
              step={column.step}
            />
          ))}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            aria-label={labels.remove}
            onClick={() => onRemove(index)}
            disabled={fields.length <= 1}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      {canAddMore ? (
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          {labels.add}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{labels.maxReached}</p>
      )}
    </div>
  );
}
