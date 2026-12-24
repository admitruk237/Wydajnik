import { useTranslations } from 'next-intl';
import { FormDialog } from '@/shared/ui/form-dialog';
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
    <FormDialog open={date !== null} onOpenChange={onOpenChange} title={tLog('title')}>
      {date && productivityMeasure && (
        <EntryForm initialDate={date} productivityMeasure={productivityMeasure} onSaved={onSaved} />
      )}
    </FormDialog>
  );
}
