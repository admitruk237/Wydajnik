'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useAuthTabs } from '../model/useAuthTabs';
import { LoginTabPanel } from './LoginTabPanel';
import { RegisterTabPanel } from './RegisterTabPanel';
import { ForgotPasswordTabPanel } from './ForgotPasswordTabPanel';

interface Props {
  defaultTab: 'login' | 'register';
}

export function LoginRegisterCard({ defaultTab }: Props) {
  const t = useTranslations('landing');
  const {
    tab,
    setTab,
    loginForm,
    handleLogin,
    registerForm,
    handleRegister,
    forgotPasswordForm,
    handleForgotPassword,
  } = useAuthTabs(defaultTab);

  const titleKey =
    tab === 'login'
      ? 'welcomeBackTitle'
      : tab === 'register'
        ? 'createAccountTitle'
        : 'forgotPasswordTitle';
  const subtitleKey =
    tab === 'login'
      ? 'welcomeBackSubtitle'
      : tab === 'register'
        ? 'createAccountSubtitle'
        : 'forgotPasswordSubtitle';

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(titleKey)}</h2>
        <p className="mt-1 text-muted-foreground">{t(subtitleKey)}</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
        {tab !== 'forgot-password' && (
          <TabsList className="relative grid w-full grid-cols-2">
            <span
              className={cn(
                'absolute inset-y-1.5 left-1.5 z-0 w-[calc(50%-6px)] rounded-sm bg-background shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none dark:bg-white/10',
                tab === 'login' ? 'translate-x-0' : 'translate-x-full',
              )}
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
        )}

        <LoginTabPanel
          form={loginForm}
          onSubmit={handleLogin}
          onForgotPasswordClick={() => setTab('forgot-password')}
        />
        <RegisterTabPanel form={registerForm} onSubmit={handleRegister} />
        <ForgotPasswordTabPanel
          form={forgotPasswordForm}
          onSubmit={handleForgotPassword}
          onBackToLoginClick={() => setTab('login')}
        />
      </Tabs>
    </div>
  );
}
