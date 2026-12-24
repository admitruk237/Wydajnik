import { useTranslations } from 'next-intl';
import { DatePickerField } from '@/shared/ui/date-picker-field';
import { TimeRangeFields } from '@/shared/ui/time-range-fields';
import type { UseLeaveDialogResult } from '../model/useLeaveDialog';

interface Props {
  dialog: UseLeaveDialogResult;
}

export function LeaveDateFields({ dialog }: Props) {
  const t = useTranslations('leaveDays');
  const { isHourly, from, to, openPicker, handlePickerOpenChange } = dialog;

  const fromField = (
    <DatePickerField
      id="leave-from"
      label={isHourly ? t('date') : t('from')}
      value={from}
      open={openPicker === 'from'}
      onOpenChange={(open) => handlePickerOpenChange('from', open)}
      onSelect={dialog.handleFromSelect}
    />
  );

  if (isHourly) {
    return (
      <>
        {fromField}
        <TimeRangeFields
          startLabel={t('timeFrom')}
          endLabel={t('timeTo')}
          start={dialog.startTime}
          end={dialog.endTime}
          onStartChange={dialog.handleStartTimeChange}
          onEndChange={dialog.handleEndTimeChange}
        />
      </>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fromField}
      <DatePickerField
        id="leave-to"
        label={t('to')}
        value={to}
        open={openPicker === 'to'}
        onOpenChange={(open) => handlePickerOpenChange('to', open)}
        onSelect={dialog.handleToSelect}
      />
    </div>
  );
}
