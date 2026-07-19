'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { PasswordInput } from '@/shared/ui/password-input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { getMe, meQueryKey, useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { OAuthButtons } from './OAuthButtons';
import { useLoginMutation } from '../model/useLoginMutation';
import { useRegisterMutation } from '../model/useRegisterMutation';
import { getPostAuthRedirect } from '../model/getPostAuthRedirect';
import {
  createLoginSchema,
  createRegisterSchema,
  type LoginFormInput,
  type LoginFormOutput,
  type RegisterFormInput,
  type RegisterFormOutput,
} from '../model/schema';

interface Props {
  defaultTab: 'login' | 'register';
}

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

export function LoginRegisterCard({ defaultTab }: Props) {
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

  // ── Login form ──────────────────────────────────────────────────────────────
  const loginSchema = useMemo(() => createLoginSchema(tv), [tv]);

  const loginForm = useForm<LoginFormInput, unknown, LoginFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function handleLogin(data: LoginFormOutput) {
    try {
      await loginMutation.mutateAsync({ email: data.email, password: data.password });
      const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
      router.replace(getPostAuthRedirect(me));
    } catch (err) {
      toast.error(isNetworkError(err) ? t('networkError') : t('loginError'), {
        description: debugDetail(err),
      });
    }
  }

  // ── Register form ───────────────────────────────────────────────────────────
  const registerSchema = useMemo(() => createRegisterSchema(tv), [tv]);

  const registerForm = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  async function handleRegister(data: RegisterFormOutput) {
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
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {tab === 'login' ? t('welcomeBackTitle') : t('createAccountTitle')}
        </h2>
        <p className="mt-1 text-muted-foreground">
          {tab === 'login' ? t('welcomeBackSubtitle') : t('createAccountSubtitle')}
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
      <TabsList className="relative grid w-full grid-cols-2">
        <motion.span
          className="absolute inset-y-1.5 left-1.5 z-0 w-[calc(50%-6px)] rounded-sm bg-background shadow-sm dark:bg-white/10"
          animate={{ x: tab === 'login' ? '0%' : '100%' }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        />
        <TabsTrigger
          value="login"
          className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
        >
          {t('loginTab')}
        </TabsTrigger>
        <TabsTrigger
          value="register"
          className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
        >
          {t('registerTab')}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="login" className="space-y-4">
        <Form {...loginForm}>
          <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
            <FormField
              control={loginForm.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('email')}</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder={t('emailPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={loginForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('password')}</FormLabel>
                  <FormControl>
                    <PasswordInput {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              variant="default"
              size="lg"
              className="w-full"
              disabled={loginForm.formState.isSubmitting}
            >
              {t('loginButton')}
            </Button>
          </form>
        </Form>
        <OAuthButtons />
      </TabsContent>

      <TabsContent value="register" className="space-y-4">
        <Form {...registerForm}>
          <form onSubmit={registerForm.handleSubmit(handleRegister)} className="space-y-4">
            <FormField
              control={registerForm.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('email')}</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder={t('emailPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={registerForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('password')}</FormLabel>
                  <FormControl>
                    <PasswordInput {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={registerForm.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('displayName')}</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              variant="default"
              size="lg"
              className="w-full"
              disabled={registerForm.formState.isSubmitting}
            >
              {t('registerButton')}
            </Button>
          </form>
        </Form>
        <OAuthButtons />
      </TabsContent>
      </Tabs>
    </div>
  );
}
