import { useTranslations } from 'next-intl';
import { formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import type { ShiftTimes } from '../model/scheduleDraft';
import type { ShiftDuration } from '../model/shiftDuration';
import { ShiftTimeFields } from './ShiftTimeFields';

interface Props {
  shift: ShiftTimes;
  duration: ShiftDuration | null;
  canAdd: boolean;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  onAdd: () => void;
}

export function CustomShiftForm({
  shift,
  duration,
  canAdd,
  onStartChange,
  onEndChange,
  onAdd,
}: Props) {
  const t = useTranslations('schedule');
  const summary = duration
    ? t('shiftDuration', {
        hours: formatNumber(duration.totalHours),
        night: formatNumber(duration.nightHours),
      })
    : null;

  return (
    <div className="space-y-3 rounded-md border p-3">
      <ShiftTimeFields
        startLabel={t('shiftStart')}
        endLabel={t('shiftEnd')}
        start={shift.start}
        end={shift.end}
        summary={summary}
        onStartChange={onStartChange}
        onEndChange={onEndChange}
      />
      <Button type="button" className="w-full" disabled={!canAdd} onClick={onAdd}>
        {t('addCustomShift')}
      </Button>
    </div>
  );
}
