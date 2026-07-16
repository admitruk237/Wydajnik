'use client';

import type { ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';

interface Props {
  rows: { id: string; renderMin: () => ReactNode; renderMax: () => ReactNode; renderRate: () => ReactNode }[];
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

export function ThresholdsFieldArray({
  rows,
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
}: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem] items-center gap-1.5 text-xs font-medium text-muted-foreground sm:gap-2">
        <span className="truncate">{levelLabel}</span>
        <span className="truncate">{minLabel}</span>
        <span className="truncate">{maxLabel}</span>
        <span className="truncate">{rateLabel}</span>
        <span />
      </div>
      {rows.map((row, index) => (
        <div key={row.id} className="space-y-1">
          <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem] items-start gap-1.5 sm:gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-sm font-medium">
              {index + 1}
            </span>
            {row.renderMin()}
            {row.renderMax()}
            {row.renderRate()}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label={deleteLabel}
              onClick={() => onRemove(index)}
              disabled={rows.length <= 1}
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
