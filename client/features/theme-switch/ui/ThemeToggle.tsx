'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/shared/ui/button';

function subscribeNever(): () => void {
  return () => {};
}

function useIsMounted(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations('common');
  const mounted = useIsMounted();

  if (!mounted) {
    return <Button variant="secondary" size="icon" disabled aria-label={t('toggleTheme')} />;
  }

  const toggleTheme = () => {
    const isDark = theme === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';

    // Use the max of the layout viewport and the physical screen size, not
    // just window.innerWidth/innerHeight — on mobile, those shrink/grow as
    // the browser's address bar shows or hides mid-interaction, so a radius
    // computed from a stale (smaller) reading leaves part of the screen
    // uncovered when the toolbar later hides, and that remainder just snaps
    // to the new theme instead of animating.
    const viewportWidth = Math.max(window.innerWidth, window.screen.width);
    const viewportHeight = Math.max(window.innerHeight, window.screen.height);

    const originX = isDark ? 0 : viewportWidth;
    const originY = isDark ? viewportHeight : 0;
    const maxRadius = Math.hypot(viewportWidth, viewportHeight) * 1.1;

    if (!document.startViewTransition) {
      setTheme(nextTheme);
      return;
    }

    document.documentElement.style.setProperty('--vt-x', `${originX}px`);
    document.documentElement.style.setProperty('--vt-y', `${originY}px`);
    document.documentElement.style.setProperty('--vt-r', `${maxRadius}px`);

    const transition = document.startViewTransition(() => {
      setTheme(nextTheme);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${originX}px ${originY}px)`,
            `circle(${maxRadius}px at ${originX}px ${originY}px)`,
          ],
        },
        {
          duration: 700,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    });
  };

  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label={t('toggleTheme')}
      onClick={toggleTheme}
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
