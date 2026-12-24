import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { entriesQueryKeyPrefix, shiftMonth } from '@/entities/entry';
import {
  useDeleteScheduleDayMutation,
  useSaveScheduleMutation,
  useScheduleQuery,
} from '@/entities/schedule';
import { buildMonthGrid, diffDrafts, draftFromDays, isDraftValid } from './scheduleDraft';
import { useDraftPainting, type UseDraftPaintingResult } from './useDraftPainting';
import { useShiftStamps, type UseShiftStampsResult } from './useShiftStamps';

interface UseScheduleEditorResult {
  grid: (string | null)[];
  shifts: UseShiftStampsResult;
  painting: UseDraftPaintingResult;
  canFillWeekdays: boolean;
  isLoading: boolean;
  isSaving: boolean;
  canSave: boolean;
  handleSave: () => Promise<void>;
}

export function useScheduleEditor(
  month: string,
  isShiftTimeRequired: boolean,
  onSaved: () => void
): UseScheduleEditorResult {
  const t = useTranslations('schedule');
  const queryClient = useQueryClient();
  const { data: schedule, isPending } = useScheduleQuery(month);
  const { data: previousSchedule } = useScheduleQuery(shiftMonth(month, -1));
  const saveScheduleMutation = useSaveScheduleMutation();
  const deleteScheduleDayMutation = useDeleteScheduleDayMutation();

  const initialDraft = useMemo(() => draftFromDays(schedule?.days ?? []), [schedule]);
  const knownDays = useMemo(
    () => [...(schedule?.days ?? []), ...(previousSchedule?.days ?? [])],
    [schedule, previousSchedule]
  );
  const grid = useMemo(() => buildMonthGrid(month), [month]);
  const shifts = useShiftStamps(knownDays, isShiftTimeRequired);
  const { brush } = shifts;
  const painting = useDraftPainting({ month, initialDraft, brush });
  const isSaving = saveScheduleMutation.isPending || deleteScheduleDayMutation.isPending;

  async function handleSave() {
    const { upserts, deletes } = diffDrafts(initialDraft, painting.draft);
    try {
      await Promise.all([
        upserts.length > 0 ? saveScheduleMutation.mutateAsync({ days: upserts }) : null,
        ...deletes.map((date) => deleteScheduleDayMutation.mutateAsync(date)),
      ]);
      await queryClient.invalidateQueries({ queryKey: entriesQueryKeyPrefix });
      toast.success(t('saveSuccess'));
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  return {
    grid,
    shifts,
    painting,
    canFillWeekdays: brush?.kind === 'shift' || brush?.kind === 'work',
    isLoading: isPending,
    isSaving,
    canSave: !isPending && !isSaving && isDraftValid(painting.draft, isShiftTimeRequired),
    handleSave,
  };
}
