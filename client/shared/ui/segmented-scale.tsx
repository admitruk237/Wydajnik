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
}

function segmentState(
  index: number,
  activeIndex: number | null
): 'passed' | 'current' | 'upcoming' {
  if (activeIndex === null || index > activeIndex) return 'upcoming';
  return index === activeIndex ? 'current' : 'passed';
}

function clampPercent(progress: number): number {
  return Math.min(MARKER_MAX_PERCENT, Math.max(MARKER_MIN_PERCENT, progress * MARKER_MAX_PERCENT));
}

interface ScaleMarkerProps {
  progress: number;
}

function ScaleMarker({ progress }: ScaleMarkerProps) {
  const position = `${clampPercent(progress)}%`;

  return (
    <svg
      className="absolute inset-x-0 top-full mt-1 h-2 w-full overflow-visible stroke-foreground stroke-2"
      aria-hidden
    >
      <line x1={position} x2={position} y1="0" y2="100%" />
    </svg>
  );
}

export function SegmentedScale({
  segments,
  activeIndex,
  activeProgress,
  markerLabel,
  ariaLabel,
}: Props) {
  return (
    <div role="img" aria-label={ariaLabel} className="w-full">
      <div className="flex gap-0.5">
        {segments.map((segment, index) => (
          <div
            key={segment.key}
            className={segmentVariants({ state: segmentState(index, activeIndex) })}
          >
            {index === activeIndex && <ScaleMarker progress={activeProgress} />}
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-0.5">
        {segments.map((segment, index) => (
          <div
            key={segment.key}
            className={cn(
              'min-w-0 flex-1 text-xs leading-tight',
              index === activeIndex ? 'font-semibold text-foreground' : 'text-muted-foreground'
            )}
          >
            <span className="block truncate">{segment.label}</span>
            {segment.caption && <span className="hidden truncate sm:block">{segment.caption}</span>}
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-foreground">{markerLabel}</p>
    </div>
  );
}
