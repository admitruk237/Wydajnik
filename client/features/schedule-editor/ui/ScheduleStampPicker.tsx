import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatShiftLabel, shiftKey } from '@/entities/schedule';
import { Button } from '@/shared/ui/button';
import { isSameBrush } from '../model/brush';
import type { ScheduleBrush, ShiftTimes } from '../model/scheduleDraft';
import { StampButton } from './StampButton';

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
  const options: { key: string; brush: ScheduleBrush; label: string }[] = [
    ...stamps.map(({ start, end }) => ({
      key: shiftKey(start, end),
      brush: { kind: 'shift' as const, start, end },
      label: formatShiftLabel(start, end),
    })),
    ...(canMarkWorkWithoutTime
      ? [{ key: 'work', brush: { kind: 'work' as const }, label: t('stampWork') }]
      : []),
    { key: 'off', brush: { kind: 'off' }, label: t('stampOff') },
    { key: 'clear', brush: { kind: 'clear' }, label: t('stampClear') },
  ];

  return (
    <div role="group" aria-label={t('stampsLabel')} className="grid grid-cols-3 gap-2">
      {options.map((option) => (
        <StampButton
          key={option.key}
          label={option.label}
          isActive={isSameBrush(brush, option.brush)}
          onClick={() => onBrushSelect(option.brush)}
        />
      ))}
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
