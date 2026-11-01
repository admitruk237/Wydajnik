import { Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';

interface Props {
  isUndoAvailable: boolean;
  canReset: boolean;
  onUndo: () => void;
  onReset: () => void;
  onFillWeekdays: () => void;
  onClearMonth: () => void;
}

export function ScheduleToolbar({
  isUndoAvailable,
  canReset,
  onUndo,
  onReset,
  onFillWeekdays,
  onClearMonth,
}: Props) {
  const t = useTranslations('schedule');

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!isUndoAvailable}
        onClick={onUndo}
      >
        <Undo2 aria-hidden />
        {t('undo')}
      </Button>
      <Button type="button" variant="ghost" size="sm" disabled={!canReset} onClick={onReset}>
        {t('resetChanges')}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={onFillWeekdays}>
        {t('fillWeekdays')}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={onClearMonth}>
        {t('clearMonth')}
      </Button>
    </div>
  );
}
