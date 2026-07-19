'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/shared/ui/form';
import { formatAmount } from '@/shared/lib/format';
import { useCustomBonuses } from '../model/useCustomBonuses';
import {
  createCustomBonusSchema,
  type CustomBonusFormInput,
  type CustomBonusFormOutput,
} from '../model/schema';

export function CustomBonusesSection() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const tv = useTranslations('validation');
  const { bonuses, addBonus, removeBonus, isAdding, isDeleting } = useCustomBonuses();

  const schema = createCustomBonusSchema(tv);

  const form = useForm<CustomBonusFormInput, unknown, CustomBonusFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      amount: '' as unknown as undefined,
    },
  });

  async function onValid(data: CustomBonusFormOutput) {
    try {
      await addBonus(data.name, data.amount);
      form.reset({ name: '', amount: '' as unknown as undefined });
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

        <Form {...form}>
          <form
            className="flex items-end gap-2 border-t pt-3"
            onSubmit={form.handleSubmit(onValid)}
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="flex-1 space-y-1">
                  <Label htmlFor="custom-bonus-name">{t('customBonusNameLabel')}</Label>
                  <FormControl>
                    <Input id="custom-bonus-name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem className="w-28 space-y-1">
                  <Label htmlFor="custom-bonus-amount">{t('customBonusAmountLabel')}</Label>
                  <FormControl>
                    <Input
                      id="custom-bonus-amount"
                      type="number"
                      step="0.01"
                      {...field}
                      value={(field.value as string | undefined) ?? ''}
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isAdding}>
              {t('addBonusButton')}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
