'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/shared/ui/card';
import { PendingDayOffPayouts } from '@/features/day-off-payout';
import { LeaveDays } from '@/features/leave-days';
import type { MonthlySummary, WidgetData } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { isAkordThresholdsMissing } from '../model/thresholdState';
import { useThresholdLadder } from '../model/useThresholdLadder';
import { useThresholdStats } from '../model/useThresholdStats';
import { AkordThresholdsHint } from './AkordThresholdsHint';
import { PayBreakdown } from './PayBreakdown';
import { ThresholdFigures } from './ThresholdFigures';
import { ThresholdLadder } from './ThresholdLadder';
import { ThresholdPush } from './ThresholdPush';
import { ThresholdStats } from './ThresholdStats';

interface Props {
  month: string;
  widgets: WidgetData;
  settings: UserSettings;
  monthly: MonthlySummary;
  remainingWorkingDays: number;
}

export function ThresholdWidget({ month, widgets, settings, monthly, remainingWorkingDays }: Props) {
  const t = useTranslations('dashboard');
  const ladder = useThresholdLadder(settings, widgets.productivity);
  const isThresholdsMissing = isAkordThresholdsMissing(
    settings.employmentType,
    ladder.configuredThresholds
  );
  const stats = useThresholdStats({
    widgets,
    settings,
    remainingWorkingDays,
  });

  if (!widgets.currentThreshold && !isThresholdsMissing && !ladder.hasLadder) {
    return (
      <Card>
        <CardContent className="pt-4 sm:pt-6">
          <p className="text-lg font-semibold sm:text-2xl">{t('noThreshold')}</p>
        </CardContent>
      </Card>
    );
  }

  const netTotal = settings.employmentType === 'umowa_o_prace' ? monthly.netTotal : null;
  const hasNet = netTotal !== null;

  return (
    <Card>
      <CardContent className="space-y-6 pt-4 sm:pt-6">
        <ThresholdFigures
          productivity={widgets.productivity}
          measure={settings.productivityMeasure}
          moneyLabel={hasNet ? t('netSalaryLabel') : t('monthEarnings')}
          money={hasNet ? netTotal : monthly.total}
          currency={settings.currency}
        />

        {isThresholdsMissing && <AkordThresholdsHint />}
        {!isThresholdsMissing && ladder.hasLadder && (
          <ThresholdLadder
            segments={ladder.segments}
            activeIndex={ladder.activeIndex}
            activeProgress={ladder.activeProgress}
            marker={ladder.marker}
            measure={settings.productivityMeasure}
            currency={settings.currency}
          />
        )}

        <div>
          <ThresholdStats items={stats} />
          {hasNet && (
            <p className="text-xs text-muted-foreground">{t('netSalaryDisclaimer')}</p>
          )}
        </div>

        {hasNet && <PayBreakdown monthly={monthly} currency={settings.currency} />}

        <PendingDayOffPayouts
          payouts={monthly.pendingDayOffPayouts}
          currency={settings.currency}
        />

        <LeaveDays
          month={month}
          availability={{
            isContractEmployment: settings.employmentType === 'umowa_o_prace',
            agencyPaysVacation: settings.agencyPaysVacation,
            agencyPaysSickLeave: settings.agencyPaysSickLeave,
          }}
          vacationPay={monthly.leaveSupplement}
          sickPay={monthly.sickPay}
          currency={settings.currency}
        />

        <ThresholdPush
          widgets={widgets}
          monthly={monthly}
          currency={settings.currency}
          remainingWorkingDays={remainingWorkingDays}
        />
      </CardContent>
    </Card>
  );
}
