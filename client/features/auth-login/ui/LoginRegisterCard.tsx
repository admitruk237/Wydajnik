'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useAuthTabs } from '../model/useAuthTabs';
import { LoginTabPanel } from './LoginTabPanel';
import { RegisterTabPanel } from './RegisterTabPanel';

interface Props {
  defaultTab: 'login' | 'register';
}

export function LoginRegisterCard({ defaultTab }: Props) {
  const t = useTranslations('landing');
  const { tab, setTab, loginForm, handleLogin, registerForm, handleRegister } =
    useAuthTabs(defaultTab);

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

        <LoginTabPanel form={loginForm} onSubmit={handleLogin} />
        <RegisterTabPanel form={registerForm} onSubmit={handleRegister} />
      </Tabs>
    </div>
  );
}
