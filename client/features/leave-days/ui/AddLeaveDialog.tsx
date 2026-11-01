import { useTranslations } from 'next-intl';
import { formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { DatePickerField } from '@/shared/ui/date-picker-field';
import { FormDialog } from '@/shared/ui/form-dialog';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { TimeRangeFields } from '@/shared/ui/time-range-fields';
import { LEAVE_TYPE_LABEL_KEYS } from '../model/labels';
import type { UseLeaveDaysResult } from '../model/useLeaveDays';

interface Props {
  leave: UseLeaveDaysResult;
}

export function AddLeaveDialog({ leave }: Props) {
  const {
    dialogType: type,
    mode,
    canChooseHours,
    from,
    to,
    startTime,
    endTime,
    openPicker,
    preview: { dayCount, hours },
    canSave,
    isSaving,
    handleOpenChange: onOpenChange,
    handleModeChange: onModeChange,
    handlePickerOpenChange: onPickerOpenChange,
    handleFromSelect: onFromSelect,
    handleToSelect: onToSelect,
    handleStartTimeChange: onStartTimeChange,
    handleEndTimeChange: onEndTimeChange,
    handleSave: onSave,
  } = leave;
  const t = useTranslations('leaveDays');
  const isHourly = canChooseHours && mode === 'hours';
  const preview = isHourly
    ? t('previewPartial', { hours: formatNumber(hours) })
    : type === 'sick'
      ? t('previewSick', { days: dayCount })
      : t('previewHours', { days: dayCount, hours: formatNumber(hours) });

  return (
    <FormDialog
      open={type !== null}
      onOpenChange={onOpenChange}
      title={type ? t(LEAVE_TYPE_LABEL_KEYS[type].add) : ''}
    >

        {canChooseHours && (
          <SegmentedControl
            label={t('modeLabel')}
            options={[
              { value: 'days', label: t('modeDays') },
              { value: 'hours', label: t('modeHours') },
            ]}
            value={mode}
            onChange={onModeChange}
          />
        )}

        {isHourly ? (
          <>
            <DatePickerField
              id="leave-date"
              label={t('date')}
              value={from}
              open={openPicker === 'from'}
              onOpenChange={(open) => onPickerOpenChange('from', open)}
              onSelect={onFromSelect}
            />
            <TimeRangeFields
              startLabel={t('timeFrom')}
              endLabel={t('timeTo')}
              start={startTime}
              end={endTime}
              summary={null}
              onStartChange={onStartTimeChange}
              onEndChange={onEndTimeChange}
            />
          </>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <DatePickerField
              id="leave-from"
              label={t('from')}
              value={from}
              open={openPicker === 'from'}
              onOpenChange={(open) => onPickerOpenChange('from', open)}
              onSelect={onFromSelect}
            />
            <DatePickerField
              id="leave-to"
              label={t('to')}
              value={to}
              open={openPicker === 'to'}
              onOpenChange={(open) => onPickerOpenChange('to', open)}
              onSelect={onToSelect}
            />
          </div>
        )}

        {type === 'force_majeure' && (
          <p className="text-xs text-muted-foreground">{t('forceMajeureHint')}</p>
        )}
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {preview}
        </p>
        <Button type="button" disabled={!canSave} onClick={onSave}>
          {isSaving ? t('saving') : t('save')}
        </Button>
    </FormDialog>
  );
}
