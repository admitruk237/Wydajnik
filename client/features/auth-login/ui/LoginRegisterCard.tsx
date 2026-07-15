'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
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
import { useLoginMutation, useRegisterMutation, getPostAuthRedirect } from '../index';

export function LoginRegisterCard() {
  const t = useTranslations('landing');
  const tv = useTranslations('validation');
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();
  const queryClient = useQueryClient();
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.replace(getPostAuthRedirect(user));
    }
  }, [loading, user, router]);

  // ── Login form ──────────────────────────────────────────────────────────────
  const loginSchema = z.object({
    email: z.string().email(tv('email')),
    password: z.string().min(1, tv('required')),
  });
  type LoginValues = z.infer<typeof loginSchema>;

  const loginForm = useForm<LoginValues>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function handleLogin(data: LoginValues) {
    setLoginError(null);
    try {
      await loginMutation.mutateAsync({ email: data.email, password: data.password });
      const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
      router.replace(getPostAuthRedirect(me));
    } catch {
      setLoginError(t('loginError'));
    }
  }

  // ── Register form ───────────────────────────────────────────────────────────
  const registerSchema = z.object({
    email: z.string().email(tv('email')),
    password: z.string().min(8, tv('passwordMin')),
    displayName: z.string().optional(),
  });
  type RegisterValues = z.infer<typeof registerSchema>;

  const registerForm = useForm<RegisterValues>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  async function handleRegister(data: RegisterValues) {
    setRegisterError(null);
    try {
      await registerMutation.mutateAsync({
        email: data.email,
        password: data.password,
        displayName: data.displayName || undefined,
      });
      const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
      router.replace(getPostAuthRedirect(me));
    } catch {
      setRegisterError(t('registerError'));
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="mx-auto flex max-w-md flex-col gap-4 py-4 sm:gap-6 sm:py-8"
    >
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:mt-2 sm:text-base">{t('subtitle')}</p>
      </div>

      <Card>
      <CardHeader>
        <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">{t('loginTab')}</TabsTrigger>
            <TabsTrigger value="register">{t('registerTab')}</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Form {...loginForm}>
              <form
                onSubmit={loginForm.handleSubmit(handleLogin)}
                className="mt-3 space-y-3 sm:mt-4 sm:space-y-4"
              >
                <FormField
                  control={loginForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('email')}</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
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
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {loginError && (
                  <p className="text-sm text-destructive">{loginError}</p>
                )}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loginForm.formState.isSubmitting}
                >
                  {t('loginButton')}
                </Button>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="register">
            <Form {...registerForm}>
              <form
                onSubmit={registerForm.handleSubmit(handleRegister)}
                className="mt-3 space-y-3 sm:mt-4 sm:space-y-4"
              >
                <FormField
                  control={registerForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('email')}</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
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
                        <Input type="password" {...field} />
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
                {registerError && (
                  <p className="text-sm text-destructive">{registerError}</p>
                )}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={registerForm.formState.isSubmitting}
                >
                  {t('registerButton')}
                </Button>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </CardHeader>
      <CardContent>
        <OAuthButtons />
      </CardContent>
      </Card>
    </motion.div>
  );
}
