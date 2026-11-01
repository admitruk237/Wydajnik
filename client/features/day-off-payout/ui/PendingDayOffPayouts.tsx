'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { PendingDayOffPayout } from '@/entities/entry';
import { formatAmount, formatFullDate, formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { useDayOffPayout } from '../model/useDayOffPayout';

interface Props {
  payouts: PendingDayOffPayout[];
  currency: string;
}

export function PendingDayOffPayouts({ payouts, currency }: Props) {
  const t = useTranslations('dayOffPayout');
  const locale = useLocale();
  const { payingEntryId, handlePaidClick } = useDayOffPayout();

  if (payouts.length === 0) return null;

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{t('title')}</h3>
      <ul className="divide-y border-y">
        {payouts.map((payout) => (
          <li key={payout.entryId} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="font-medium tabular-nums">
                {formatAmount(payout.amount)} {currency}
              </p>
              <p className="text-xs text-muted-foreground">
                {t('dayLine', {
                  date: formatFullDate(payout.date, locale),
                  hours: formatNumber(payout.hours),
                })}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={payingEntryId !== null}
              onClick={() => handlePaidClick(payout.entryId)}
            >
              {payingEntryId === payout.entryId ? t('paying') : t('paidButton')}
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{t('hint')}</p>
    </section>
  );
}
