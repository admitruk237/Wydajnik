import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatAmount, formatHours, formatNumber } from '@/shared/lib/format';
import { getProductivityLevel, productivityLevelClass } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import type { RowFigures } from '../model/rowFigures';

interface MetricProps {
  label: string;
  className?: string;
  children: ReactNode;
}

function Metric({ label, className, children }: MetricProps) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('text-sm font-medium', className)}>{children}</dd>
    </div>
  );
}

interface Props {
  figures: RowFigures;
  settings: UserSettings;
}

export function MonthDayMetrics({ figures, settings }: Props) {
  const t = useTranslations('dashboard');
  const isContractType = settings.employmentType === 'umowa_o_prace';

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
      <Metric label={t('tablePoints')}>
        <span className="inline-flex items-center gap-1">
          {formatNumber(figures.points)}
          {figures.hasSuspiciousPoints && (
            <AlertTriangle className="h-3.5 w-3.5 text-destructive" role="img">
              <title>{t('suspiciousPointsHint')}</title>
            </AlertTriangle>
          )}
        </span>
      </Metric>
      <Metric
        label={t('tableProductivity')}
        className={productivityLevelClass(getProductivityLevel(figures.productivity))}
      >
        {formatNumber(figures.productivity)}
      </Metric>
      <Metric label={t('tableHours')}>{formatHours(figures.hours)}</Metric>
      <Metric label={t('tableEarnings')}>{formatAmount(figures.total)}</Metric>
      {(isContractType || settings.nightBonusEnabled) && (
        <Metric label={t('tableNightHours')} className="text-night">
          {formatHours(figures.nightHours)} ({formatAmount(figures.nightBonus)})
        </Metric>
      )}
      {!isContractType && settings.housingBonusEnabled && (
        <Metric label={t('tableHousing')}>{formatAmount(figures.housingBonus)}</Metric>
      )}
      {isContractType && (
        <>
          <Metric
            label={t('tableOvertimeDay')}
            className={cn(figures.overtimeDayHours > 0 && 'text-destructive')}
          >
            {formatHours(figures.overtimeDayHours)}
          </Metric>
          <Metric
            label={t('tableOvertimeNight')}
            className={cn(figures.overtimeNightHours > 0 && 'text-destructive')}
          >
            {formatHours(figures.overtimeNightHours)}
          </Metric>
          <Metric label={t('tableAkord')}>{formatAmount(figures.akordBonus)}</Metric>
        </>
      )}
    </dl>
  );
}
