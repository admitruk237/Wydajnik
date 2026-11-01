'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const COUNT_UP_DURATION_MS = 250;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void): () => void {
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

function easeOut(progress: number): number {
  return 1 - (1 - progress) ** 2;
}

interface Props {
  value: number;
  formatter: (value: number) => string;
  className?: string;
}

export function CountUp({ value, formatter, className }: Props) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      previous.current = value;
      return;
    }

    const from = previous.current;
    const startedAt = performance.now();
    let frame = 0;

    function tick(now: number) {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / COUNT_UP_DURATION_MS));
      setDisplay(from + (value - from) * easeOut(progress));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        previous.current = value;
      }
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, prefersReducedMotion]);

  return <span className={className}>{formatter(prefersReducedMotion ? value : display)}</span>;
}
