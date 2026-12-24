'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useAuthTabs, type AuthTab, type SignInTab } from '../model/useAuthTabs';
import { ForgotPasswordTabPanel } from './ForgotPasswordTabPanel';
import { LoginTabPanel } from './LoginTabPanel';
import { RegisterTabPanel } from './RegisterTabPanel';

const HEADING_KEYS = {
  login: { title: 'welcomeBackTitle', subtitle: 'welcomeBackSubtitle' },
  register: { title: 'createAccountTitle', subtitle: 'createAccountSubtitle' },
  'forgot-password': { title: 'forgotPasswordTitle', subtitle: 'forgotPasswordSubtitle' },
} as const satisfies Record<AuthTab, { title: string; subtitle: string }>;

const SIGN_IN_TABS = [
  { value: 'login', labelKey: 'loginTab' },
  { value: 'register', labelKey: 'registerTab' },
] as const;

interface Props {
  defaultTab: SignInTab;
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

  function handleTabChange(value: string) {
    const nextTab = SIGN_IN_TABS.find((signInTab) => signInTab.value === value);
    if (nextTab) setTab(nextTab.value);
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {t(HEADING_KEYS[tab].title)}
        </h2>
        <p className="mt-1 text-muted-foreground">{t(HEADING_KEYS[tab].subtitle)}</p>
      </div>

      <Tabs value={tab} onValueChange={handleTabChange}>
        {tab !== 'forgot-password' && (
          <TabsList className="relative grid w-full grid-cols-2">
            <span
              className={cn(
                'absolute inset-y-1.5 left-1.5 z-0 w-[calc(50%-6px)] rounded-sm bg-tab-indicator shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none',
                tab === 'login' ? 'translate-x-0' : 'translate-x-full'
              )}
            />
            {SIGN_IN_TABS.map(({ value, labelKey }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                {t(labelKey)}
              </TabsTrigger>
            ))}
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
