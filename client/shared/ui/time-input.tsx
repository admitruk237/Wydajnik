import type { ComponentProps, FocusEvent } from 'react';
import { TIME_INPUT_MAX_LENGTH } from '@/shared/config/time';
import { completeTimeInput, formatTimeInput } from '@/shared/lib/timeInput';
import { Input } from '@/shared/ui/input';

interface Props extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> {
  value: string;
  onValueChange: (value: string) => void;
}

export function TimeInput({ onValueChange, onBlur, ...props }: Props) {
  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    onValueChange(completeTimeInput(event.target.value));
    onBlur?.(event);
  }

  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      maxLength={TIME_INPUT_MAX_LENGTH}
      onChange={(event) => onValueChange(formatTimeInput(event.target.value))}
      onBlur={handleBlur}
    />
  );
}
