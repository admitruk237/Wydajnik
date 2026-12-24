'use client';

import { useTranslations } from 'next-intl';
import { Plus, X } from 'lucide-react';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import type { FirstStepsChecklist } from '../model/checklist';
import { FirstStepItem } from './FirstStepItem';

interface Props {
  checklist: FirstStepsChecklist;
  onAddEntry: () => void;
  onOpenSummary: () => void;
  onOpenSchedule: () => void;
  onDismiss: () => void;
}

export function FirstSteps({
  checklist,
  onAddEntry,
  onOpenSummary,
  onOpenSchedule,
  onDismiss,
}: Props) {
  const t = useTranslations('firstSteps');
  const itemLabels = { doneLabel: t('done'), todoLabel: t('todo') };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">{t('title')}</CardTitle>
        <Button variant="ghost" size="icon" aria-label={t('dismiss')} onClick={onDismiss}>
          <X />
        </Button>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          <FirstStepItem isDone={checklist.hasEntry} title={t('entryTitle')} {...itemLabels}>
            <Button variant="hivis" onClick={onAddEntry}>
              <Plus />
              {t('entryAction')}
            </Button>
          </FirstStepItem>
          <FirstStepItem isDone={checklist.hasSummary} title={t('summaryTitle')} {...itemLabels}>
            <Button variant="outline" onClick={onOpenSummary}>
              {t('summaryAction')}
            </Button>
          </FirstStepItem>
          <FirstStepItem isDone={checklist.hasSchedule} title={t('scheduleTitle')} {...itemLabels}>
            <Button variant="outline" onClick={onOpenSchedule}>
              {t('scheduleAction')}
            </Button>
          </FirstStepItem>
          <FirstStepItem isDone={false} title={t('thresholdsTitle')} {...itemLabels}>
            <Button variant="link" asChild>
              <Link href="/profile">{t('thresholdsAction')}</Link>
            </Button>
          </FirstStepItem>
        </ul>
      </CardContent>
    </Card>
  );
}
