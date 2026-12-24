import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';

interface Props {
  hasActions: boolean;
  onAddEntry: () => void;
  onOpenSummary: () => void;
}

export function DashboardHeader({ hasActions, onAddEntry, onOpenSummary }: Props) {
  const t = useTranslations('dashboard');

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t('title')}</h1>
        {hasActions && (
          <div className="flex flex-wrap gap-2">
            <Button variant="hivis" onClick={onAddEntry}>
              <Plus />
              {t('addEntry')}
            </Button>
            <Button variant="outline" onClick={onOpenSummary}>
              {t('summaryButton')}
            </Button>
          </div>
        )}
      </div>
      {hasActions && <p className="text-sm text-muted-foreground">{t('buttonsHint')}</p>}
    </div>
  );
}
