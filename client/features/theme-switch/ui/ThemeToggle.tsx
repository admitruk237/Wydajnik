'use client';

import { Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { useThemeToggle } from '../model/useThemeToggle';

export function ThemeToggle() {
  const t = useTranslations('common');
  const { isMounted, isDark, toggleTheme } = useThemeToggle();
  const Icon = isDark ? Sun : Moon;

  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label={t('toggleTheme')}
      disabled={!isMounted}
      onClick={toggleTheme}
    >
      {isMounted && <Icon className="h-4 w-4" />}
    </Button>
  );
}
