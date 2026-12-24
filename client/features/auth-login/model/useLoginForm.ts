import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { createLoginSchema, type LoginFormInput, type LoginFormOutput } from './schema';
import { useAuthRequest } from './useAuthRequest';
import { useLoginMutation } from './useLoginMutation';

interface UseLoginFormResult {
  loginForm: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  handleLogin: (data: LoginFormOutput) => Promise<void>;
}

export function useLoginForm(): UseLoginFormResult {
  const tv = useTranslations('validation');
  const loginMutation = useLoginMutation();
  const runAuthRequest = useAuthRequest('loginError');
  const schema = useMemo(() => createLoginSchema(tv), [tv]);
  const loginForm = useForm<LoginFormInput, unknown, LoginFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  return {
    loginForm,
    handleLogin: (data) => runAuthRequest(() => loginMutation.mutateAsync(data)),
  };
}
