import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Skeleton } from '@/shared/ui/skeleton';
import { Button } from '@/shared/ui/button';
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
  const editor = useScheduleEditor(month, isShiftTimeRequired, onSaved);
  const { canReset } = editor;

  useEffect(() => {
    onDirtyChange(canReset);
  }, [canReset, onDirtyChange]);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t('editorHint')}</p>

      <ScheduleStampPicker
        stamps={editor.stamps}
        brush={editor.brush}
        canMarkWorkWithoutTime={!editor.isShiftTimeRequired}
        isCustomFormOpen={editor.isCustomFormOpen}
        onBrushSelect={editor.handleBrushSelect}
        onCustomFormToggle={editor.handleCustomFormToggle}
      />

      {editor.isCustomFormOpen && (
        <CustomShiftForm
          shift={editor.customShift}
          duration={editor.customShiftDuration}
          canAdd={editor.canAddCustomShift}
          onStartChange={editor.handleCustomStartChange}
          onEndChange={editor.handleCustomEndChange}
          onAdd={editor.handleCustomShiftAdd}
        />
      )}

      {editor.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <ScheduleCalendar
          grid={editor.grid}
          draft={editor.draft}
          onStrokeStart={editor.handleStrokeStart}
          onStrokeEnter={editor.handleStrokeEnter}
          onKeyboardActivate={editor.handleDayActivate}
        />
      )}

      <ScheduleToolbar
        isUndoAvailable={editor.isUndoAvailable}
        canReset={editor.canReset}
        canFillWeekdays={editor.canFillWeekdays}
        onUndo={editor.handleUndo}
        onReset={editor.handleReset}
        onFillWeekdays={editor.handleFillWeekdays}
        onClearMonth={editor.handleClearMonth}
      />

      <Button type="button" disabled={!editor.canSave} onClick={editor.handleSave}>
        {editor.isSaving ? t('saving') : t('saveButton')}
      </Button>
    </div>
  );
}
