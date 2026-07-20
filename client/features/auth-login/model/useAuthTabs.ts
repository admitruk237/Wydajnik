import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { getMe, meQueryKey, useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { useLoginMutation } from './useLoginMutation';
import { useRegisterMutation } from './useRegisterMutation';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import {
  createLoginSchema,
  createRegisterSchema,
  type LoginFormInput,
  type LoginFormOutput,
  type RegisterFormInput,
  type RegisterFormOutput,
} from './schema';

// TEMPORARY diagnostic detail — no devtools access on the reporting device
// (iOS Safari), so surface the real failure as the toast's description
// instead of guessing. Remove once the iOS auth issue is confirmed fixed.
function debugDetail(err: unknown): string {
  if (isAxiosError(err)) {
    if (err.response) {
      return `HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`;
    }
    if (err.request) {
      return `no response (network/CORS): ${err.message}`;
    }
    return `request setup error: ${err.message}`;
  }
  return err instanceof Error ? err.message : String(err);
}

// A request that never got a response at all (offline, CORS block, DNS
// failure, timeout) is a distinct, more actionable case for the user than a
// server-returned error (wrong password, duplicate email) — worth its own
// message instead of collapsing both into one generic "couldn't log in".
function isNetworkError(err: unknown): boolean {
  return isAxiosError(err) && !err.response;
}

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
