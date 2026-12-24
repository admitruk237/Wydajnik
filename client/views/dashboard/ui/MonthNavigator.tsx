import { useLocale, useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { formatMonthLabel } from '@/shared/lib/format';

interface Props {
  month: string;
  isCurrentMonth: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

export function MonthNavigator({ month, isCurrentMonth, onPrevMonth, onNextMonth }: Props) {
  const t = useTranslations('dashboard');
  const locale = useLocale();

  return (
    <div className="flex items-center justify-center gap-2">
      <Button
        variant="outline"
        size="icon"
        className="h-9 w-9 sm:h-10 sm:w-10"
        aria-label={t('prevMonth')}
        onClick={onPrevMonth}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-40 text-center text-sm font-medium capitalize sm:text-base">
        {formatMonthLabel(month, locale)}
      </span>
      <Button
        variant="outline"
        size="icon"
        className="h-9 w-9 sm:h-10 sm:w-10"
        aria-label={t('nextMonth')}
        disabled={isCurrentMonth}
        onClick={onNextMonth}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
