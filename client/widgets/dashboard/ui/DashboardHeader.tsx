import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';

interface Props {
  onAddEntry: () => void;
  onOpenSummary: () => void;
}

export function DashboardHeader({ onAddEntry, onOpenSummary }: Props) {
  const t = useTranslations('dashboard');

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            className="animate-attention-pulse sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
            onClick={onAddEntry}
          >
            <Plus className="h-4 w-4" />
            {t('addEntry')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
            onClick={onOpenSummary}
          >
            {t('summaryButton')}
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{t('buttonsHint')}</p>
    </>
  );
}
