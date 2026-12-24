import { Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { describeRange } from '../model/describeRange';
import { LEAVE_TYPE_LABEL_KEYS } from '../model/labels';
import type { LeaveRange } from '../model/leaveDays';

interface Props {
  ranges: LeaveRange[];
  isRemoving: boolean;
  onRemove: (range: LeaveRange) => void;
}

export function LeaveRangeList({ ranges, isRemoving, onRemove }: Props) {
  const t = useTranslations('leaveDays');
  const locale = useLocale();

  return (
    <ul className="divide-y border-y">
      {ranges.map((range) => (
        <li
          key={`${range.type}-${range.from}`}
          className="flex items-center justify-between gap-3 py-2 text-sm"
        >
          <div className="min-w-0">
            <p className="font-medium">{t(LEAVE_TYPE_LABEL_KEYS[range.type].name)}</p>
            <p className="text-xs text-muted-foreground">{describeRange(range, locale, t)}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('remove')}
            disabled={isRemoving}
            onClick={() => onRemove(range)}
          >
            <Trash2 aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
}
