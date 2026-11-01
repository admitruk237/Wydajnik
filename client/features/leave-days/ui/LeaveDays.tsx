'use client';

import { Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatAmount, formatNumber, formatShortDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { LEAVE_TYPE_LABEL_KEYS } from '../model/labels';
import { useLeaveDays, type LeaveAvailability } from '../model/useLeaveDays';
import { AddLeaveDialog } from './AddLeaveDialog';

interface Props {
  month: string;
  availability: LeaveAvailability;
  vacationPay: number;
  sickPay: number;
  currency: string;
}

export function LeaveDays({ month, availability, vacationPay, sickPay, currency }: Props) {
  const t = useTranslations('leaveDays');
  const locale = useLocale();
  const leave = useLeaveDays(month, availability);

  if (leave.availableTypes.length === 0) return null;

  const showAmounts = !availability.isContractEmployment;

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium">{t('title')}</h3>
      <div className="grid grid-cols-3 gap-2">
        {leave.availableTypes.map((type) => (
          <Button
            key={type}
            type="button"
            variant="outline"
            size="segment"
            onClick={() => leave.handleOpen(type)}
          >
            {t(LEAVE_TYPE_LABEL_KEYS[type].name)}
          </Button>
        ))}
      </div>

      {leave.ranges.length > 0 && (
        <ul className="divide-y border-y">
          {leave.ranges.map((range) => (
            <li key={range.from} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{t(LEAVE_TYPE_LABEL_KEYS[range.type].name)}</p>
                <p className="text-xs text-muted-foreground">
                  {range.from === range.to
                    ? formatShortDate(range.from, locale)
                    : `${formatShortDate(range.from, locale)} – ${formatShortDate(range.to, locale)}`}
                  {' · '}
                  {range.type === 'sick'
                    ? t('daysCount', { days: range.dates.length })
                    : t('hoursCount', { hours: formatNumber(range.hours) })}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('remove')}
                disabled={leave.isRemoving}
                onClick={() => leave.handleRemove(range)}
              >
                <Trash2 aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {showAmounts && (vacationPay > 0 || sickPay > 0) && (
        <dl className="space-y-1 text-sm">
          {vacationPay > 0 && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t('vacationPay')}</dt>
              <dd className="whitespace-nowrap tabular-nums">
                {formatAmount(vacationPay)} {currency}
              </dd>
            </div>
          )}
          {sickPay > 0 && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t('sickPay')}</dt>
              <dd className="whitespace-nowrap tabular-nums">
                {formatAmount(sickPay)} {currency}
              </dd>
            </div>
          )}
        </dl>
      )}

      <AddLeaveDialog
        type={leave.dialogType}
        from={leave.from}
        to={leave.to}
        dayCount={leave.preview.dayCount}
        hours={leave.preview.hours}
        canSave={leave.canSave}
        isSaving={leave.isSaving}
        onOpenChange={leave.handleOpenChange}
        onFromChange={leave.handleFromChange}
        onToChange={leave.handleToChange}
        onSave={leave.handleSave}
      />
    </section>
  );
}
