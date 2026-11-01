import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Skeleton } from "@/shared/ui/skeleton";
import { Button } from "@/shared/ui/button";
import { formatFullDate } from "@/shared/lib/format";
import { useScheduleEditor } from "../model/useScheduleEditor";
import { LeaveHoursField } from "./LeaveHoursField";
import { ScheduleCalendar } from "./ScheduleCalendar";
import { ScheduleLegend } from "./ScheduleLegend";
import { ScheduleModePicker } from "./ScheduleModePicker";
import { ScheduleToolbar } from "./ScheduleToolbar";
import { ShiftTimeFields } from "./ShiftTimeFields";

interface Props {
  month: string;
  canUseLeave: boolean;
  onSaved: () => void;
  onDirtyChange: (isDirty: boolean) => void;
}

export function ScheduleEditorBody({
  month,
  canUseLeave,
  onSaved,
  onDirtyChange,
}: Props) {
  const t = useTranslations("schedule");
  const locale = useLocale();
  const {
    modeOptions,
    selectedLeaveDay,
    grid,
    draft,
    isLoading,
    isSaving,
    canSave,
    selectedDay,
    defaultShiftStart,
    defaultShiftEnd,
    mode,
    isUndoAvailable,
    canReset,
    handleModeChange,
    handleStrokeStart,
    handleStrokeEnter,
    handleDayActivate,
    handleUndo,
    handleReset,
    handleDefaultShiftStartChange,
    handleDefaultShiftEndChange,
    handleSelectedShiftChange,
    handleSelectedLeaveHoursChange,
    handleFillWeekdays,
    handleClearMonth,
    handleSave,
  } = useScheduleEditor(month, canUseLeave, onSaved);

  useEffect(() => {
    onDirtyChange(canReset);
  }, [canReset, onDirtyChange]);

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <p className="text-sm text-muted-foreground">{t("editorHint")}</p>

      <ShiftTimeFields
        startLabel={t("defaultShiftStart")}
        endLabel={t("defaultShiftEnd")}
        start={defaultShiftStart}
        end={defaultShiftEnd}
        onStartChange={handleDefaultShiftStartChange}
        onEndChange={handleDefaultShiftEndChange}
      />

      <ScheduleModePicker
        options={modeOptions}
        mode={mode}
        onModeChange={handleModeChange}
      />

      <ScheduleToolbar
        isUndoAvailable={isUndoAvailable}
        canReset={canReset}
        onUndo={handleUndo}
        onReset={handleReset}
        onFillWeekdays={handleFillWeekdays}
        onClearMonth={handleClearMonth}
      />

      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <ScheduleCalendar
          grid={grid}
          draft={draft}
          selectedDate={selectedDay?.date ?? null}
          onStrokeStart={handleStrokeStart}
          onStrokeEnter={handleStrokeEnter}
          onKeyboardActivate={handleDayActivate}
        />
      )}

      <ScheduleLegend showLeave={canUseLeave} />

      {selectedDay && (
        <div className="space-y-2 rounded-md border p-3">
          <p className="text-sm font-medium">
            {t("selectedDayTitle", {
              date: formatFullDate(selectedDay.date, locale),
            })}
          </p>
          <ShiftTimeFields
            startLabel={t("shiftStart")}
            endLabel={t("shiftEnd")}
            start={selectedDay.shiftStart ?? ""}
            end={selectedDay.shiftEnd ?? ""}
            onStartChange={(value) =>
              handleSelectedShiftChange("shiftStart", value)
            }
            onEndChange={(value) =>
              handleSelectedShiftChange("shiftEnd", value)
            }
          />
        </div>
      )}

      {selectedLeaveDay && (
        <div className="space-y-2 rounded-md border p-3">
          <p className="text-sm font-medium">
            {t("selectedLeaveTitle", {
              date: formatFullDate(selectedLeaveDay.date, locale),
            })}
          </p>
          <LeaveHoursField
            label={t("leaveHours")}
            value={selectedLeaveDay.leaveHours}
            onChange={handleSelectedLeaveHoursChange}
          />
        </div>
      )}

      <Button type="button" disabled={!canSave} onClick={handleSave}>
        {isSaving ? t("saving") : t("saveButton")}
      </Button>
    </div>
  );
}
