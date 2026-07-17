'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { formatAmount } from '@/shared/lib/format';
import { useCustomBonuses } from '../model/useCustomBonuses';

export function CustomBonusesSection() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const { bonuses, addBonus, removeBonus, isAdding, isDeleting } = useCustomBonuses();

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');

  async function handleAdd() {
    const trimmedName = name.trim();
    const trimmedAmount = amount.trim();
    const parsedAmount = Number(trimmedAmount);
    const isValidAmount = trimmedAmount !== '' && Number.isFinite(parsedAmount) && parsedAmount > 0;
    if (!trimmedName || !isValidAmount) return;

    try {
      await addBonus(trimmedName, parsedAmount);
      setName('');
      setAmount('');
    } catch {
      toast.error(tCommon('error'));
    }
  }

  async function handleRemove(id: string) {
    try {
      await removeBonus(id);
    } catch {
      toast.error(tCommon('error'));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('customBonusesSection')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {bonuses.length === 0 ? (
          <p className="text-xs text-muted-foreground sm:text-sm">
            {t('noCustomBonuses')}
          </p>
        ) : (
          <ul className="space-y-2">
            {bonuses.map((bonus) => (
              <li key={bonus.id} className="flex items-center justify-between gap-2 text-sm">
                <span>{bonus.name}</span>
                <span className="flex items-center gap-2">
                  {formatAmount(bonus.amount)}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={tCommon('delete')}
                    disabled={isDeleting}
                    onClick={() => handleRemove(bonus.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-end gap-2 border-t pt-3">
          <div className="flex-1 space-y-1">
            <Label htmlFor="custom-bonus-name">{t('customBonusNameLabel')}</Label>
            <Input
              id="custom-bonus-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="w-28 space-y-1">
            <Label htmlFor="custom-bonus-amount">{t('customBonusAmountLabel')}</Label>
            <Input
              id="custom-bonus-amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <Button type="button" onClick={handleAdd} disabled={isAdding}>
            {t('addBonusButton')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
