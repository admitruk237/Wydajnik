import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatShiftLabel, shiftKey } from '@/entities/schedule';
import { Button } from '@/shared/ui/button';
import { isSameBrush } from '../model/brush';
import type { ScheduleBrush, ShiftTimes } from '../model/scheduleDraft';

interface Props {
  stamps: ShiftTimes[];
  brush: ScheduleBrush | null;
  canMarkWorkWithoutTime: boolean;
  isCustomFormOpen: boolean;
  onBrushSelect: (brush: ScheduleBrush) => void;
  onCustomFormToggle: () => void;
}

export function ScheduleStampPicker({
  stamps,
  brush,
  canMarkWorkWithoutTime,
  isCustomFormOpen,
  onBrushSelect,
  onCustomFormToggle,
}: Props) {
  const t = useTranslations('schedule');
  const fixedBrushes: { brush: ScheduleBrush; label: string }[] = [
    ...(canMarkWorkWithoutTime ? [{ brush: { kind: 'work' } as const, label: t('stampWork') }] : []),
    { brush: { kind: 'off' }, label: t('stampOff') },
    { brush: { kind: 'clear' }, label: t('stampClear') },
  ];

  return (
    <div role="group" aria-label={t('stampsLabel')} className="grid grid-cols-3 gap-2">
      {stamps.map((stamp) => {
        const stampBrush: ScheduleBrush = { kind: 'shift', ...stamp };
        const isActive = isSameBrush(brush, stampBrush);
        return (
          <Button
            key={shiftKey(stamp.start, stamp.end)}
            type="button"
            size="segment"
            variant={isActive ? 'default' : 'outline'}
            aria-pressed={isActive}
            onClick={() => onBrushSelect(stampBrush)}
          >
            {formatShiftLabel(stamp.start, stamp.end)}
          </Button>
        );
      })}
      {fixedBrushes.map((item) => {
        const isActive = isSameBrush(brush, item.brush);
        return (
          <Button
            key={item.brush.kind}
            type="button"
            size="segment"
            variant={isActive ? 'default' : 'outline'}
            aria-pressed={isActive}
            onClick={() => onBrushSelect(item.brush)}
          >
            {item.label}
          </Button>
        );
      })}
      <Button
        type="button"
        size="segment"
        variant={isCustomFormOpen ? 'secondary' : 'ghost'}
        aria-expanded={isCustomFormOpen}
        onClick={onCustomFormToggle}
      >
        <Plus aria-hidden />
        {t('stampCustom')}
      </Button>
    </div>
  );
}
