'use client';

import type { ReactNode } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form';
import { Input } from '@/shared/ui/input';
import { PasswordInput } from '@/shared/ui/password-input';
import { Textarea } from '@/shared/ui/textarea';

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: Path<T>;
  label: string;
  kind?: 'text' | 'email' | 'password' | 'multiline';
  placeholder?: string;
  labelAction?: ReactNode;
  className?: string;
}

export function TextField<T extends FieldValues, TOutput>({
  control,
  name,
  label,
  kind = 'text',
  placeholder,
  labelAction,
  className,
}: Props<T, TOutput>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <div className="flex items-center justify-between">
            <FormLabel>{label}</FormLabel>
            {labelAction}
          </div>
          <FormControl>
            {kind === 'password' ? (
              <PasswordInput placeholder={placeholder} {...field} />
            ) : kind === 'multiline' ? (
              <Textarea placeholder={placeholder} {...field} />
            ) : (
              <Input type={kind} placeholder={placeholder} {...field} />
            )}
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
