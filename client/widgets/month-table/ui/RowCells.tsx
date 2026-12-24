import { useTranslations } from 'next-intl';
import { AlertTriangle } from 'lucide-react';
import { TableCell } from '@/shared/ui/table';
import { CountUp } from '@/shared/ui/count-up';
import { cn } from '@/shared/lib/cn';
import { formatAmount, formatHours, formatNumber } from '@/shared/lib/format';
import { getProductivityLevel, productivityLevelClass } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import type { RowFigures } from '../model/rowFigures';

interface Props {
  figures: RowFigures;
  settings: UserSettings;
  showManagerialHours: boolean;
  animateTotal?: boolean;
}

export function RowCells({ figures, settings, showManagerialHours, animateTotal = false }: Props) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const isContractType = settings.employmentType === 'umowa_o_prace';
  const overtimeClass = (hours: number) => cn(hours > 0 && 'text-destructive');

  return (
    <>
      <TableCell>
        <span className="inline-flex items-center gap-1">
          {formatNumber(figures.points)}
          {figures.hasSuspiciousPoints && (
            <AlertTriangle className="h-3.5 w-3.5 text-destructive" role="img">
              <title>{t('suspiciousPointsHint')}</title>
            </AlertTriangle>
          )}
        </span>
      </TableCell>
      <TableCell className={productivityLevelClass(getProductivityLevel(figures.productivity))}>
        {formatNumber(figures.productivity)}
      </TableCell>
      <TableCell>
        {figures.threshold ? `${tCommon('level')} ${figures.threshold.level}` : t('noThreshold')}
      </TableCell>
      <TableCell>{formatHours(figures.hours)}</TableCell>
      {showManagerialHours && <TableCell>{formatHours(figures.managerialHours)}</TableCell>}
      {(isContractType || settings.nightBonusEnabled) && (
        <TableCell className="text-night">
          {formatHours(figures.nightHours)} ({formatAmount(figures.nightBonus)})
        </TableCell>
      )}
      {!isContractType && settings.housingBonusEnabled && (
        <TableCell>{formatAmount(figures.housingBonus)}</TableCell>
      )}
      {isContractType && (
        <>
          <TableCell className={overtimeClass(figures.overtimeDayHours)}>
            {formatHours(figures.overtimeDayHours)}
          </TableCell>
          <TableCell className={overtimeClass(figures.overtimeNightHours)}>
            {formatHours(figures.overtimeNightHours)}
          </TableCell>
          <TableCell>{formatAmount(figures.akordBonus)}</TableCell>
        </>
      )}
      <TableCell>
        {animateTotal ? (
          <CountUp value={figures.total} formatter={formatAmount} />
        ) : (
          formatAmount(figures.total)
        )}
      </TableCell>
    </>
  );
}
