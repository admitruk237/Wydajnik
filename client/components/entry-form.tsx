'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getMonth, upsertEntry } from '@/lib/api/entries';
import { currentMonthString } from '@/lib/month';
import type { ProductivityMeasure } from '@/lib/types';

interface EntryFormProps {
  date: string;
  productivityMeasure: ProductivityMeasure;
}

export function EntryForm({ date, productivityMeasure }: EntryFormProps) {
  const t = useTranslations('log');
  const tCommon = useTranslations('common');

  const [totalValue, setTotalValue] = useState('');
  const [hoursWorked, setHoursWorked] = useState('');
  const [nightHours, setNightHours] = useState('');
  const [housingApplies, setHousingApplies] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const month = date.slice(0, 7);
        const result = await getMonth(month);
        if (cancelled) return;
        const existing = result.days.find((day) => day.date === date);
        if (existing) {
          setTotalValue(String(existing.totalValue));
          setHoursWorked(String(existing.hoursWorked));
          setNightHours(String(existing.nightHours));
          setHousingApplies(existing.housingApplies);
        } else {
          setTotalValue('');
          setHoursWorked('');
          setNightHours('');
          setHousingApplies(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [date]);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const dto = {
      date,
      totalValue: Number(totalValue) || 0,
      hoursWorked: Number(hoursWorked) || 0,
      nightHours: Number(nightHours) || 0,
      housingApplies,
    };

    setSaving(true);
    toast.success(t('saveSuccess'));

    try {
      await upsertEntry(dto);
    } catch {
      toast.error(t('saveError'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {tCommon('loading')}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <Label htmlFor="date">{t('date')}</Label>
            <Input id="date" type="date" value={date} disabled />
          </div>

          <div className="space-y-1">
            <Label htmlFor="totalValue">{totalValueLabel}</Label>
            <Input
              id="totalValue"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={totalValue}
              onChange={(event) => setTotalValue(event.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="hoursWorked">{t('hoursWorked')}</Label>
            <Input
              id="hoursWorked"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              value={hoursWorked}
              onChange={(event) => setHoursWorked(event.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="nightHours">{t('nightHours')}</Label>
            <Input
              id="nightHours"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              value={nightHours}
              onChange={(event) => setNightHours(event.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="housingApplies"
              checked={housingApplies}
              onCheckedChange={(checked) => setHousingApplies(checked === true)}
            />
            <Label htmlFor="housingApplies">{t('housingApplies')}</Label>
          </div>

          <Button type="submit" disabled={saving}>
            {t('saveButton')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function defaultDate(): string {
  const now = new Date();
  return `${currentMonthString(now)}-${String(now.getDate()).padStart(2, '0')}`;
}
