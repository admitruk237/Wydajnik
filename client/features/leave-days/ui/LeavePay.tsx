import { useTranslations } from 'next-intl';
import { formatAmount } from '@/shared/lib/format';

interface Props {
  vacationPay: number;
  sickPay: number;
  currency: string;
}

export function LeavePay({ vacationPay, sickPay, currency }: Props) {
  const t = useTranslations('leaveDays');
  const rows = [
    { label: t('vacationPay'), amount: vacationPay },
    { label: t('sickPay'), amount: sickPay },
  ].filter(({ amount }) => amount > 0);

  if (rows.length === 0) return null;

  return (
    <dl className="space-y-1 text-sm">
      {rows.map(({ label, amount }) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="whitespace-nowrap tabular-nums">
            {formatAmount(amount)} {currency}
          </dd>
        </div>
      ))}
    </dl>
  );
}
