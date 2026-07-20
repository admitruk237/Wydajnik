import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { SummaryEntryForm } from '@/features/summary-entry';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  open: boolean;
  productivityMeasure: ProductivityMeasure | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function SummaryDialog({ open, productivityMeasure, onOpenChange, onSaved }: Props) {
  const t = useTranslations('dashboard');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('summaryButton')}</DialogTitle>
        </DialogHeader>
        {productivityMeasure && (
          <SummaryEntryForm productivityMeasure={productivityMeasure} onSaved={onSaved} />
        )}
      </DialogContent>
    </Dialog>
  );
}
