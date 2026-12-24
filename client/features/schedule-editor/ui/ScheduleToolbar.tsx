import { Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';

interface Props {
  isUndoAvailable: boolean;
  canReset: boolean;
  canFillWeekdays: boolean;
  onUndo: () => void;
  onReset: () => void;
  onFillWeekdays: () => void;
  onClearMonth: () => void;
}

export function ScheduleToolbar({
  isUndoAvailable,
  canReset,
  canFillWeekdays,
  onUndo,
  onReset,
  onFillWeekdays,
  onClearMonth,
}: Props) {
  const t = useTranslations('schedule');

  return (
    <div className="grid grid-cols-2 gap-2">
      <Button
        type="button"
        variant="outline"
        size="segment"
        disabled={!canFillWeekdays}
        onClick={onFillWeekdays}
      >
        {t('fillWeekdays')}
      </Button>
      <Button type="button" variant="outline" size="segment" onClick={onClearMonth}>
        {t('clearMonth')}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="segment"
        disabled={!isUndoAvailable}
        onClick={onUndo}
      >
        <Undo2 aria-hidden />
        {t('undo')}
      </Button>
      <Button type="button" variant="ghost" size="segment" disabled={!canReset} onClick={onReset}>
        {t('resetChanges')}
      </Button>
    </div>
  );
}
