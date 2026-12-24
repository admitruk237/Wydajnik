import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { createRegisterSchema, type RegisterFormInput, type RegisterFormOutput } from './schema';
import { useAuthRequest } from './useAuthRequest';
import { useRegisterMutation } from './useRegisterMutation';

interface UseRegisterFormResult {
  registerForm: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>;
  handleRegister: (data: RegisterFormOutput) => Promise<void>;
}

export function useRegisterForm(): UseRegisterFormResult {
  const tv = useTranslations('validation');
  const registerMutation = useRegisterMutation();
  const runAuthRequest = useAuthRequest('registerError');
  const schema = useMemo(() => createRegisterSchema(tv), [tv]);
  const registerForm = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  return {
    registerForm,
    handleRegister: ({ displayName, ...credentials }) =>
      runAuthRequest(() =>
        registerMutation.mutateAsync({ ...credentials, displayName: displayName || undefined })
      ),
  };
}
