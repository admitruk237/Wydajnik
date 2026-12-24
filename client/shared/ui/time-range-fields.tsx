import { useId } from 'react';
import { TIME_PLACEHOLDER_END, TIME_PLACEHOLDER_START } from '@/shared/config/time';
import { Label } from '@/shared/ui/label';
import { TimeInput } from '@/shared/ui/time-input';

interface Props {
  startLabel: string;
  endLabel: string;
  start: string;
  end: string;
  summary?: string | null;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
}

export function TimeRangeFields({
  startLabel,
  endLabel,
  start,
  end,
  summary = null,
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
          <TimeInput
            id={startId}
            placeholder={TIME_PLACEHOLDER_START}
            value={start}
            onValueChange={onStartChange}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={endId}>{endLabel}</Label>
          <TimeInput
            id={endId}
            placeholder={TIME_PLACEHOLDER_END}
            value={end}
            onValueChange={onEndChange}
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
