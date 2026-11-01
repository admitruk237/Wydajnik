import { useId } from 'react';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { LEAVE_HOURS_STEP, MAX_LEAVE_HOURS } from '../model/constants';

interface Props {
  label: string;
  value: number | null;
  onChange: (value: string) => void;
}

export function LeaveHoursField({ label, value, onChange }: Props) {
  const inputId = useId();

  return (
    <div className="space-y-1">
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        type="number"
        inputMode="decimal"
        min={LEAVE_HOURS_STEP}
        max={MAX_LEAVE_HOURS}
        step={LEAVE_HOURS_STEP}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
