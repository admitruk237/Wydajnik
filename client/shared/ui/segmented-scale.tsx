import type { CSSProperties } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

const segmentVariants = cva('relative h-3 flex-1 first:rounded-l-sm last:rounded-r-sm sm:h-4', {
  variants: {
    state: {
      passed: 'bg-primary',
      current: 'bg-hivis',
      upcoming: 'bg-secondary',
    },
  },
  defaultVariants: { state: 'upcoming' },
});

const MARKER_MIN_PERCENT = 0;
const MARKER_MAX_PERCENT = 100;

function markerPositionStyle(progress: number): CSSProperties {
  return { ['--marker-position' as string]: `${clampPercent(progress)}%` };
}

export interface ScaleSegment {
  key: string;
  label: string;
  caption?: string;
}

interface Props {
  segments: ScaleSegment[];
  activeIndex: number | null;
  activeProgress: number;
  markerLabel: string;
  ariaLabel: string;
  size?: 'default' | 'compact';
}

function segmentState(index: number, activeIndex: number | null): 'passed' | 'current' | 'upcoming' {
  if (activeIndex === null || index > activeIndex) return 'upcoming';
  return index === activeIndex ? 'current' : 'passed';
}

function clampPercent(progress: number): number {
  return Math.min(MARKER_MAX_PERCENT, Math.max(MARKER_MIN_PERCENT, progress * MARKER_MAX_PERCENT));
}

export function SegmentedScale({
  segments,
  activeIndex,
  activeProgress,
  markerLabel,
  ariaLabel,
  size = 'default',
}: Props) {
  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <div className="flex gap-0.5">
        {segments.map((segment, index) => (
          <div key={segment.key} className={segmentVariants({ state: segmentState(index, activeIndex) })}>
            {index === activeIndex && (
              <span
                className="absolute left-(--marker-position) top-full mt-1 h-2 w-0.5 -translate-x-1/2 bg-foreground"
                style={markerPositionStyle(activeProgress)}
                aria-hidden
              />
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-0.5">
        {segments.map((segment, index) => (
          <div
            key={segment.key}
            className={cn(
              'min-w-0 flex-1 text-xs leading-tight',
              index === activeIndex ? 'font-semibold text-foreground' : 'text-muted-foreground',
            )}
          >
            <span className="block truncate">{segment.label}</span>
            {size === 'default' && segment.caption && (
              <span className="hidden truncate sm:block">{segment.caption}</span>
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-foreground">{markerLabel}</p>
    </div>
  );
}
