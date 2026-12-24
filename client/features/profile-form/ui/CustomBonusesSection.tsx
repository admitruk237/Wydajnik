'use client';

import { Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { formatAmount } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { useCustomBonuses } from '../model/useCustomBonuses';
import { AddCustomBonusForm } from './AddCustomBonusForm';

export function CustomBonusesSection() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const { bonuses, addBonus, removeBonus, isAdding, isDeleting } = useCustomBonuses();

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
          <p className="text-xs text-muted-foreground sm:text-sm">{t('noCustomBonuses')}</p>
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
        <AddCustomBonusForm isAdding={isAdding} onAdd={addBonus} />
      </CardContent>
    </Card>
  );
}
