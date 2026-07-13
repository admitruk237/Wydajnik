'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <Button variant="secondary" size="icon" aria-hidden="true" />;
  }

  const toggleTheme = () => {
    const isDark = theme === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';

    const originX = isDark ? 0 : window.innerWidth;
    const originY = isDark ? window.innerHeight : 0;
    const maxRadius = Math.hypot(window.innerWidth, window.innerHeight);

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
      aria-label="Toggle theme"
      onClick={toggleTheme}
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
