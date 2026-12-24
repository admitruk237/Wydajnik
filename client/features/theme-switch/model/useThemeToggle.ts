import { useTheme } from 'next-themes';
import { useClientValue } from '@/shared/hooks/useClientValue';
import { REVEAL_DURATION_MS, REVEAL_EASING, REVEAL_OVERSCAN } from './constants';

interface UseThemeToggleResult {
  isMounted: boolean;
  isDark: boolean;
  toggleTheme: () => void;
}

function revealFrom(corner: 'top-right' | 'bottom-left'): void {
  const width = Math.max(window.innerWidth, window.screen.width);
  const height = Math.max(window.innerHeight, window.screen.height);
  const origin = corner === 'top-right' ? `${width}px 0px` : `0px ${height}px`;
  const radius = Math.hypot(width, height) * REVEAL_OVERSCAN;

  document.documentElement.animate(
    { clipPath: [`circle(0px at ${origin})`, `circle(${radius}px at ${origin})`] },
    {
      duration: REVEAL_DURATION_MS,
      easing: REVEAL_EASING,
      pseudoElement: '::view-transition-new(root)',
    }
  );
}

export function useThemeToggle(): UseThemeToggleResult {
  const { theme, setTheme } = useTheme();
  const isMounted = useClientValue(() => true, false);
  const isDark = theme === 'dark';

  function toggleTheme() {
    const nextTheme = isDark ? 'light' : 'dark';
    if (!document.startViewTransition) {
      setTheme(nextTheme);
      return;
    }
    const transition = document.startViewTransition(() => setTheme(nextTheme));
    void transition.ready.then(() => revealFrom(isDark ? 'bottom-left' : 'top-right'));
  }

  return { isMounted, isDark, toggleTheme };
}
