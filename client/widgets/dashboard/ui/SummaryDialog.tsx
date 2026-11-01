import { useTranslations } from 'next-intl';
import { FormDialog } from '@/shared/ui/form-dialog';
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
    <FormDialog open={open} onOpenChange={onOpenChange} title={t('summaryButton')}>
      {productivityMeasure && (
        <SummaryEntryForm productivityMeasure={productivityMeasure} onSaved={onSaved} />
      )}
    </FormDialog>
  );
}
