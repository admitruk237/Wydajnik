export const PRODUCTIVITY_LOW_MAX = 136;
export const PRODUCTIVITY_HIGH_MIN = 201;
export const SUSPICIOUS_DAILY_POINTS = 3000;

export const IMPLAUSIBLE_DAILY_POINTS = 3500;

type ProductivityLevel = 'low' | 'normal' | 'high';

export function getProductivityLevel(productivity: number | null): ProductivityLevel {
  if (productivity === null) return 'normal';
  if (productivity <= PRODUCTIVITY_LOW_MAX) return 'low';
  if (productivity <= PRODUCTIVITY_HIGH_MIN) return 'normal';
  return 'high';
}

export function productivityLevelClass(level: ProductivityLevel): string {
  if (level === 'high') return 'text-hivis-ink font-semibold';
  if (level === 'normal') return 'text-success font-medium';
  return 'text-muted-foreground';
}
