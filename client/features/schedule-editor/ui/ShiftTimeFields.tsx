import { useId } from 'react';
import { completeTimeInput } from '@/features/entry-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  SHIFT_TIME_PLACEHOLDER_END,
  SHIFT_TIME_PLACEHOLDER_START,
  SHIFT_TIME_MAX_LENGTH,
} from '../model/constants';

interface Props {
  startLabel: string;
  endLabel: string;
  start: string;
  end: string;
  summary: string | null;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
}

export function ShiftTimeFields({
  startLabel,
  endLabel,
  start,
  end,
  summary,
  onStartChange,
  onEndChange,
}: Props) {
  const startId = useId();
  const endId = useId();

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor={startId}>{startLabel}</Label>
          <Input
            id={startId}
            type="text"
            inputMode="numeric"
            placeholder={SHIFT_TIME_PLACEHOLDER_START}
            maxLength={SHIFT_TIME_MAX_LENGTH}
            value={start}
            onChange={(e) => onStartChange(e.target.value)}
            onBlur={(e) => onStartChange(completeTimeInput(e.target.value))}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={endId}>{endLabel}</Label>
          <Input
            id={endId}
            type="text"
            inputMode="numeric"
            placeholder={SHIFT_TIME_PLACEHOLDER_END}
            maxLength={SHIFT_TIME_MAX_LENGTH}
            value={end}
            onChange={(e) => onEndChange(e.target.value)}
            onBlur={(e) => onEndChange(completeTimeInput(e.target.value))}
          />
        </div>
      </div>
      {summary && (
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {summary}
        </p>
      )}
    </div>
  );
}
