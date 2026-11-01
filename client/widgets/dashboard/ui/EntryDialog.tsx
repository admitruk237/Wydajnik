import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { EntryForm } from '@/features/entry-form';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  date: string | null;
  productivityMeasure: ProductivityMeasure | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (savedDate: string) => void;
}

export function EntryDialog({ date, productivityMeasure, onOpenChange, onSaved }: Props) {
  const tLog = useTranslations('log');

  return (
    <Dialog open={date !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tLog('title')}</DialogTitle>
        </DialogHeader>
        {date && productivityMeasure && (
          <EntryForm initialDate={date} productivityMeasure={productivityMeasure} onSaved={onSaved} />
        )}
      </DialogContent>
    </Dialog>
  );
}
