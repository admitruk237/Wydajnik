import { useTranslations } from 'next-intl';
import { formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { LEAVE_TYPE_LABEL_KEYS } from '../model/labels';
import type { LeavePreview } from '../model/useLeaveDays';
import type { UseLeaveDialogResult } from '../model/useLeaveDialog';
import { LeaveDateFields } from './LeaveDateFields';

interface Props {
  dialog: UseLeaveDialogResult;
  preview: LeavePreview;
  canSave: boolean;
  isSaving: boolean;
  onSave: () => void;
}

export function AddLeaveDialog({ dialog, preview, canSave, isSaving, onSave }: Props) {
  const t = useTranslations('leaveDays');
  const { type, mode, isHourly } = dialog;

  function previewLabel(): string {
    const hours = formatNumber(preview.hours);
    if (isHourly) return t('previewPartial', { hours });
    if (type === 'sick') return t('previewSick', { days: preview.dayCount });
    return t('previewHours', { days: preview.dayCount, hours });
  }

  return (
    <FormDialog
      open={type !== null}
      onOpenChange={(open) => !open && dialog.close()}
      title={type ? t(LEAVE_TYPE_LABEL_KEYS[type].add) : ''}
    >
      {dialog.canChooseHours && (
        <SegmentedControl
          label={t('modeLabel')}
          options={[
            { value: 'days', label: t('modeDays') },
            { value: 'hours', label: t('modeHours') },
          ]}
          value={mode}
          onChange={dialog.handleModeChange}
        />
      )}
      <LeaveDateFields dialog={dialog} />
      {type === 'force_majeure' && (
        <p className="text-xs text-muted-foreground">{t('forceMajeureHint')}</p>
      )}
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {previewLabel()}
      </p>
      <Button type="button" disabled={!canSave} onClick={onSave}>
        {isSaving ? t('saving') : t('save')}
      </Button>
    </FormDialog>
  );
}
