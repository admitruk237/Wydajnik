import { useEffect, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useMeQuery } from '@/entities/user';
import { useRouter } from '@/shared/i18n/navigation';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import type {
  ForgotPasswordFormInput,
  ForgotPasswordFormOutput,
  LoginFormInput,
  LoginFormOutput,
  RegisterFormInput,
  RegisterFormOutput,
} from './schema';
import { useForgotPasswordForm } from './useForgotPasswordForm';
import { useLoginForm } from './useLoginForm';
import { useRegisterForm } from './useRegisterForm';

export type SignInTab = 'login' | 'register';
export type AuthTab = SignInTab | 'forgot-password';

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

export function useAuthTabs(defaultTab: SignInTab): UseAuthTabsResult {
  const { data: user, isPending } = useMeQuery();
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>(defaultTab);
  const login = useLoginForm();
  const register = useRegisterForm();
  const forgotPassword = useForgotPasswordForm(() => setTab('login'));

  useEffect(() => {
    if (!isPending && user) router.replace(getPostAuthRedirect(user));
  }, [isPending, user, router]);

  return { tab, setTab, ...login, ...register, ...forgotPassword };
}
