import { useLocale, useTranslations } from 'next-intl';
import { formatAmount, formatFullDate, formatHours, formatMonthLabel } from '@/shared/lib/format';
import type { SettlementPeriod } from '@/entities/entry';

interface Props {
  period: SettlementPeriod;
}

export function SettlementPeriodBlock({ period }: Props) {
  const t = useTranslations('schedule');
  const locale = useLocale();

  return (
    <section className="space-y-1 rounded-md border bg-muted/40 p-3 text-sm sm:p-4">
      <h3 className="font-semibold">{t('settlementTitle')}</h3>
      <p>
        {t('settlementRange', {
          start: formatMonthLabel(period.startMonth, locale),
          end: formatMonthLabel(period.endMonth, locale),
        })}
      </p>
      <p>{t('settlementHours', { hours: formatHours(period.dayOffHours) })}</p>
      <p className="font-medium">
        {t('settlementPay', { amount: formatAmount(period.dayOffWorkPay) })}
      </p>
      <p>{t('settlementPayoutAfter', { date: formatFullDate(period.payoutAfter, locale) })}</p>
      <p className="text-xs text-muted-foreground">{t('settlementNote')}</p>
    </section>
  );
}
