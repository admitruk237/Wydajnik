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
import { useForgotPasswordMutation } from './useForgotPasswordMutation';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import { debugDetail, isNetworkError } from './authRequestError';
import {
  createLoginSchema,
  createRegisterSchema,
  createForgotPasswordSchema,
  type LoginFormInput,
  type LoginFormOutput,
  type RegisterFormInput,
  type RegisterFormOutput,
  type ForgotPasswordFormInput,
  type ForgotPasswordFormOutput,
} from './schema';

export type AuthTab = 'login' | 'register' | 'forgot-password';

interface UseAuthTabsResult {
  tab: AuthTab;
  setTab: (tab: AuthTab) => void;
  loginForm: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  handleLogin: (data: LoginFormOutput) => Promise<void>;
  registerForm: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>;
  handleRegister: (data: RegisterFormOutput) => Promise<void>;
  forgotPasswordForm: UseFormReturn<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>;
  handleForgotPassword: (data: ForgotPasswordFormOutput) => Promise<void>;
}

export function useAuthTabs(defaultTab: 'login' | 'register'): UseAuthTabsResult {
  const t = useTranslations('landing');
  const tv = useTranslations('validation');
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();
  const queryClient = useQueryClient();
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();
  const forgotPasswordMutation = useForgotPasswordMutation();

  const [tab, setTab] = useState<AuthTab>(defaultTab);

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
        // staleTime: 0 overrides the app-wide staleTime: Infinity default —
        // useLogoutMutation caches `null` here on logout, which would
        // otherwise be served as "fresh" forever and crash the redirect below.
        const me = await queryClient.fetchQuery({
          queryKey: meQueryKey,
          queryFn: getMe,
          staleTime: 0,
        });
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
        // staleTime: 0 — see the same override in handleLogin above.
        const me = await queryClient.fetchQuery({
          queryKey: meQueryKey,
          queryFn: getMe,
          staleTime: 0,
        });
        router.replace(getPostAuthRedirect(me));
      } catch (err) {
        toast.error(isNetworkError(err) ? t('networkError') : t('registerError'), {
          description: debugDetail(err),
        });
      }
    },
    [registerMutation, queryClient, router, t],
  );

  const forgotPasswordSchema = useMemo(() => createForgotPasswordSchema(tv), [tv]);
  const forgotPasswordForm = useForm<ForgotPasswordFormInput, unknown, ForgotPasswordFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const handleForgotPassword = useCallback(
    async (data: ForgotPasswordFormOutput) => {
      // The server always resolves 200 (anti-enumeration), so the only way
      // this mutation rejects is a network-level failure. The success toast
      // fires either way — the user isn't told whether their email exists.
      await forgotPasswordMutation.mutateAsync({ email: data.email }).catch(() => undefined);
      toast.success(t('forgotPasswordSuccess'));
      forgotPasswordForm.reset();
      setTab('login');
    },
    [forgotPasswordMutation, forgotPasswordForm, t],
  );

  return {
    tab,
    setTab,
    loginForm,
    handleLogin,
    registerForm,
    handleRegister,
    forgotPasswordForm,
    handleForgotPassword,
  };
}
