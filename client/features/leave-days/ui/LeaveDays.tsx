'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { availableLeaveTypes, type LeaveAvailability } from '../model/availableLeaveTypes';
import { LEAVE_TYPE_LABEL_KEYS } from '../model/labels';
import { useLeaveDays } from '../model/useLeaveDays';
import { AddLeaveDialog } from './AddLeaveDialog';
import { LeavePay } from './LeavePay';
import { LeaveRangeList } from './LeaveRangeList';

interface Props {
  month: string;
  availability: LeaveAvailability;
  vacationPay: number;
  sickPay: number;
  currency: string;
}

export function LeaveDays({ month, availability, vacationPay, sickPay, currency }: Props) {
  const t = useTranslations('leaveDays');
  const leave = useLeaveDays(month);
  const types = availableLeaveTypes(availability);

  if (types.length === 0) return null;

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium">{t('title')}</h3>
      <div className="grid grid-cols-2 gap-2">
        {types.map((type) => (
          <Button
            key={type}
            type="button"
            variant="outline"
            size="segment"
            onClick={() => leave.dialog.open(type)}
          >
            {t(LEAVE_TYPE_LABEL_KEYS[type].name)}
          </Button>
        ))}
      </div>

      {leave.ranges.length > 0 && (
        <LeaveRangeList
          ranges={leave.ranges}
          isRemoving={leave.isRemoving}
          onRemove={leave.handleRemove}
        />
      )}

      {!availability.isContractEmployment && (
        <LeavePay vacationPay={vacationPay} sickPay={sickPay} currency={currency} />
      )}

      <AddLeaveDialog
        dialog={leave.dialog}
        preview={leave.preview}
        canSave={leave.canSave}
        isSaving={leave.isSaving}
        onSave={leave.handleSave}
      />
    </section>
  );
}
