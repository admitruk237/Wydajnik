import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getMe, meQueryKey, useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { useLoginMutation } from './useLoginMutation';
import { useRegisterMutation } from './useRegisterMutation';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import { debugDetail, isNetworkError } from './authRequestError';
import {
  createLoginSchema,
  createRegisterSchema,
  type LoginFormInput,
  type LoginFormOutput,
  type RegisterFormInput,
  type RegisterFormOutput,
} from './schema';

interface UseAuthTabsResult {
  tab: 'login' | 'register';
  setTab: (tab: 'login' | 'register') => void;
  loginForm: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  handleLogin: (data: LoginFormOutput) => Promise<void>;
  registerForm: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>;
  handleRegister: (data: RegisterFormOutput) => Promise<void>;
}

export function useAuthTabs(defaultTab: 'login' | 'register'): UseAuthTabsResult {
  const t = useTranslations('landing');
  const tv = useTranslations('validation');
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();
  const queryClient = useQueryClient();
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();

  const [tab, setTab] = useState<'login' | 'register'>(defaultTab);

  useEffect(() => {
    if (!loading && user) {
      router.replace(getPostAuthRedirect(user));
    }
  }, [loading, user, router]);

  const loginSchema = useMemo(() => createLoginSchema(tv), [tv]);
  const loginForm = useForm<LoginFormInput, unknown, LoginFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleLogin = useCallback(
    async (data: LoginFormOutput) => {
      try {
        await loginMutation.mutateAsync({ email: data.email, password: data.password });
        const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
        router.replace(getPostAuthRedirect(me));
      } catch (err) {
        toast.error(isNetworkError(err) ? t('networkError') : t('loginError'), {
          description: debugDetail(err),
        });
      }
    },
    [loginMutation, queryClient, router, t],
  );

  const registerSchema = useMemo(() => createRegisterSchema(tv), [tv]);
  const registerForm = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  const handleRegister = useCallback(
    async (data: RegisterFormOutput) => {
      try {
        await registerMutation.mutateAsync({
          email: data.email,
          password: data.password,
          displayName: data.displayName || undefined,
        });
        const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
        router.replace(getPostAuthRedirect(me));
      } catch (err) {
        toast.error(isNetworkError(err) ? t('networkError') : t('registerError'), {
          description: debugDetail(err),
        });
      }
    },
    [registerMutation, queryClient, router, t],
  );

  return { tab, setTab, loginForm, handleLogin, registerForm, handleRegister };
}
