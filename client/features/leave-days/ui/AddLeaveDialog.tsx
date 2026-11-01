import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import type { LeaveType } from '../model/leaveDays';
import { LEAVE_TYPE_LABEL_KEYS } from '../model/labels';

interface Props {
  type: LeaveType | null;
  from: string;
  to: string;
  dayCount: number;
  hours: number;
  canSave: boolean;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onSave: () => void;
}

export function AddLeaveDialog({
  type,
  from,
  to,
  dayCount,
  hours,
  canSave,
  isSaving,
  onOpenChange,
  onFromChange,
  onToChange,
  onSave,
}: Props) {
  const t = useTranslations('leaveDays');
  const fromId = useId();
  const toId = useId();

  return (
    <Dialog open={type !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{type ? t(LEAVE_TYPE_LABEL_KEYS[type].add) : ''}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1">
            <Label htmlFor={fromId}>{t('from')}</Label>
            <Input
              id={fromId}
              type="date"
              value={from}
              onChange={(event) => onFromChange(event.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label htmlFor={toId}>{t('to')}</Label>
            <Input
              id={toId}
              type="date"
              min={from}
              value={to}
              onChange={(event) => onToChange(event.target.value)}
            />
          </div>
        </div>
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {type === 'sick'
            ? t('previewSick', { days: dayCount })
            : t('previewHours', { days: dayCount, hours: formatNumber(hours) })}
        </p>
        <Button type="button" disabled={!canSave} onClick={onSave}>
          {isSaving ? t('saving') : t('save')}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
