import type { UserSettings } from '@/entities/settings';
import { ScheduleEditor } from '@/features/schedule-editor';
import type { UseDashboardDialogsResult } from '../model/useDashboardDialogs';
import { EntryDialog } from './EntryDialog';
import { SummaryDialog } from './SummaryDialog';

interface Props {
  month: string;
  settings: UserSettings | null;
  dialogs: UseDashboardDialogsResult;
  onEntrySaved: (savedDate: string) => void;
}

export function DashboardDialogs({ month, settings, dialogs, onEntrySaved }: Props) {
  const productivityMeasure = settings?.productivityMeasure ?? null;

  return (
    <>
      <EntryDialog
        date={dialogs.entryDate}
        productivityMeasure={productivityMeasure}
        onOpenChange={(open) => !open && dialogs.closeEntry()}
        onSaved={onEntrySaved}
      />
      <ScheduleEditor
        month={month}
        isShiftTimeRequired={settings?.employmentType === 'umowa_o_prace'}
        open={dialogs.isScheduleOpen}
        onOpenChange={dialogs.setScheduleOpen}
      />
      <SummaryDialog
        open={dialogs.isSummaryOpen}
        productivityMeasure={productivityMeasure}
        onOpenChange={dialogs.setSummaryOpen}
        onSaved={() => dialogs.setSummaryOpen(false)}
      />
    </>
  );
}
