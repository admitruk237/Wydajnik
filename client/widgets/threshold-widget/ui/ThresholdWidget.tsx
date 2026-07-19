'use client';

import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import {
  Gauge,
  Coins,
  Moon,
  Home,
  PiggyBank,
  Zap,
  Clock,
  CalendarDays,
  Timer,
  Rocket,
  Wallet,
} from 'lucide-react';
import { Card, CardContent } from '@/shared/ui/card';
import { cn } from '@/shared/lib/cn';
import {
  formatCurrency,
  formatHours,
  formatNumber,
  formatNumberWithUnit,
  splitHoursMinutes,
} from '@/shared/lib/format';
import {
  calculateStayOnThreshold,
  calculatePushToNext,
  getProductivityLevel,
  productivityLevelClass,
  type MonthlySummary,
  type WidgetData,
} from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { StatItem } from './StatItem';

interface Props {
  widgets: WidgetData;
  settings: UserSettings;
  monthly: MonthlySummary;
  remainingWorkingDays: number;
}

export function ThresholdWidget({
  widgets,
  settings,
  monthly,
  remainingWorkingDays,
}: Props) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  const { restableHours } = calculateStayOnThreshold(
    widgets.currentThreshold,
    widgets.pointsBuffer,
    null,
    0,
  );
  const restable =
    restableHours !== null ? splitHoursMinutes(restableHours) : null;

  const push = calculatePushToNext({
    currentThreshold: widgets.currentThreshold,
    nextThreshold: widgets.nextThreshold,
    pointsToNext: widgets.pointsToNext,
    avgDailyHours: widgets.avgDailyHours,
    remainingWorkingDays,
    paymentType: widgets.paymentType,
    totalHours: monthly.totalHours,
    totalValue: monthly.totalValue,
  });

  if (!widgets.currentThreshold) {
    return (
      <Card>
        <CardContent className="pt-4 sm:pt-6">
          <p className="text-lg font-bold sm:text-2xl">{t('noThreshold')}</p>
        </CardContent>
      </Card>
    );
  }

  const { currentThreshold, nextThreshold } = widgets;
  const progressRange = nextThreshold
    ? nextThreshold.minValue - currentThreshold.minValue
    : null;
  const progress =
    progressRange && progressRange > 0 && widgets.productivity !== null
      ? Math.min(
          1,
          Math.max(0, (widgets.productivity - currentThreshold.minValue) / progressRange),
        )
      : null;

  return (
    <Card>
      <CardContent className="space-y-4 pt-4 sm:space-y-5 sm:pt-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground sm:text-sm">
              {t('exactProductivity')}
            </span>
          </div>
          <p
            className={cn(
              'text-3xl font-bold sm:text-4xl',
              productivityLevelClass(getProductivityLevel(widgets.productivity)),
            )}
          >
            {formatNumber(widgets.productivity)}
          </p>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {t('currentThresholdLevel', {
              value: currentThreshold.minValue,
              level: currentThreshold.level,
            })}
          </p>
          {progress !== null && (
            <div className="space-y-1 pt-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full w-[var(--progress)] rounded-full bg-primary transition-[width]"
                  style={{ '--progress': `${progress * 100}%` } as CSSProperties}
                />
              </div>
              {widgets.pointsToNext !== null && (
                <p className="text-[10px] text-muted-foreground sm:text-xs">
                  {t('pointsToNext')}: {formatNumber(widgets.pointsToNext)}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t pt-4 sm:grid-cols-3">
          <StatItem
            icon={Coins}
            label={t('currentRate')}
            value={formatNumberWithUnit(currentThreshold.rate, settings.currency)}
          />
          {settings.employmentType === 'umowa_o_prace' && monthly.netTotal !== null && (
            <StatItem
              icon={Wallet}
              label={t('netSalaryLabel')}
              value={formatNumberWithUnit(monthly.netTotal, settings.currency)}
            />
          )}
          {settings.nightBonusEnabled && (
            <StatItem
              icon={Moon}
              label={t('nightBonusRate')}
              value={formatNumberWithUnit(settings.nightBonusRate, settings.currency)}
            />
          )}
          {settings.housingBonusEnabled && (
            <StatItem
              icon={Home}
              label={t('housingBonusAmount')}
              value={formatNumberWithUnit(settings.housingBonusAmount, settings.currency)}
            />
          )}
          <StatItem
            icon={PiggyBank}
            label={t('pointsBuffer')}
            value={formatNumber(widgets.pointsBuffer)}
          />
          <StatItem
            icon={Zap}
            label={t('pointsBufferPerHour')}
            value={formatNumber(widgets.pointsBufferPerHour)}
          />
          {restable && (
            <StatItem
              icon={Clock}
              label={t('pointsBufferHours')}
              value={`${restable.hours} ${tCommon('hours')} ${restable.minutes} ${tCommon('minutes')}`}
            />
          )}
          <StatItem
            icon={CalendarDays}
            label={t('remainingWorkingDays')}
            value={String(remainingWorkingDays)}
          />
          {widgets.avgDailyHours !== null && (
            <StatItem
              icon={Timer}
              label={t('avgDailyHours')}
              value={formatHours(widgets.avgDailyHours)}
            />
          )}
        </div>

        {settings.employmentType === 'umowa_o_prace' && monthly.netTotal !== null && (
          <p className="text-[10px] text-muted-foreground sm:text-xs">
            {t('netSalaryDisclaimer')}
          </p>
        )}

        {push.achievable && (
          <div className="space-y-1 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <div className="flex items-center gap-2 text-primary">
              <Rocket className="h-4 w-4" />
              <p className="text-xs font-semibold sm:text-sm">{t('pushToNextTitle')}</p>
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {t('pushToNextRateDetailed', {
                rate: formatNumber(push.requiredRatePerHour),
              })}
            </p>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {t('pushToNextPointsDetailed', {
                points: formatNumber(widgets.pointsToNext),
              })}
            </p>
            <p className="text-xs font-medium text-primary sm:text-sm">
              {t('pushToNextBonus', {
                level: nextThreshold?.level ?? 0,
                value: formatNumber(nextThreshold?.minValue ?? null),
                amount: formatCurrency(push.thresholdBonus ?? 0, settings.currency),
              })}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
