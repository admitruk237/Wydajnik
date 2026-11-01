import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import type { ScheduleMode } from '../model/scheduleDraft';

interface Props {
  options: readonly { value: ScheduleMode; labelKey: string }[];
  mode: ScheduleMode;
  onModeChange: (mode: ScheduleMode) => void;
}

export function ScheduleModePicker({ options, mode, onModeChange }: Props) {
  const t = useTranslations('schedule');

  return (
    <div role="group" aria-label={t('modeLabel')} className="grid grid-cols-3 gap-2">
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={mode === option.value ? 'default' : 'outline'}
          aria-pressed={mode === option.value}
          onClick={() => onModeChange(option.value)}
        >
          {t(option.labelKey)}
        </Button>
      ))}
    </div>
  );
}
