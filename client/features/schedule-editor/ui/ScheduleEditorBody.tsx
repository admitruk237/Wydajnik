import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { useScheduleEditor } from '../model/useScheduleEditor';
import { CustomShiftForm } from './CustomShiftForm';
import { ScheduleCalendar } from './ScheduleCalendar';
import { ScheduleStampPicker } from './ScheduleStampPicker';
import { ScheduleToolbar } from './ScheduleToolbar';

interface Props {
  month: string;
  isShiftTimeRequired: boolean;
  onSaved: () => void;
  onDirtyChange: (isDirty: boolean) => void;
}

export function ScheduleEditorBody({ month, isShiftTimeRequired, onSaved, onDirtyChange }: Props) {
  const t = useTranslations('schedule');
  const { grid, shifts, painting, ...editor } = useScheduleEditor(
    month,
    isShiftTimeRequired,
    onSaved
  );
  const { canReset } = painting;

  useEffect(() => {
    onDirtyChange(canReset);
  }, [canReset, onDirtyChange]);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t('editorHint')}</p>

      <ScheduleStampPicker
        stamps={shifts.stamps}
        brush={shifts.brush}
        canMarkWorkWithoutTime={!isShiftTimeRequired}
        isCustomFormOpen={shifts.isCustomFormOpen}
        onBrushSelect={shifts.handleBrushSelect}
        onCustomFormToggle={shifts.handleCustomFormToggle}
      />

      {shifts.isCustomFormOpen && (
        <CustomShiftForm
          shift={shifts.customShift}
          duration={shifts.customShiftDuration}
          canAdd={shifts.canAddCustomShift}
          onStartChange={shifts.handleCustomStartChange}
          onEndChange={shifts.handleCustomEndChange}
          onAdd={shifts.handleCustomShiftAdd}
        />
      )}

      {editor.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <ScheduleCalendar
          grid={grid}
          draft={painting.draft}
          onStrokeStart={painting.handleStrokeStart}
          onStrokeEnter={painting.handleStrokeEnter}
          onKeyboardActivate={painting.handleDayActivate}
        />
      )}

      <ScheduleToolbar
        isUndoAvailable={painting.isUndoAvailable}
        canReset={canReset}
        canFillWeekdays={editor.canFillWeekdays}
        onUndo={painting.handleUndo}
        onReset={painting.handleReset}
        onFillWeekdays={painting.handleFillWeekdays}
        onClearMonth={painting.handleClearMonth}
      />

      <Button type="button" disabled={!editor.canSave} onClick={editor.handleSave}>
        {editor.isSaving ? t('saving') : t('saveButton')}
      </Button>
    </div>
  );
}
