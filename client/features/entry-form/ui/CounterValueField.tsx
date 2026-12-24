import { useTranslations } from 'next-intl';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

interface Props {
  value: string;
  onValueChange: (raw: string) => void;
}

export function CounterValueField({ value, onValueChange }: Props) {
  const t = useTranslations('log');

  return (
    <div className="space-y-1">
      <Label htmlFor="counterValue">{t('counterValue')}</Label>
      <Input
        id="counterValue"
        type="number"
        inputMode="decimal"
        step="any"
        min="0"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
      />
      <p className="text-sm text-muted-foreground">{t('counterValueHint')}</p>
    </div>
  );
}
