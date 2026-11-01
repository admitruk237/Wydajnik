const SM_COLUMN_CLASS: Record<number, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};

const LG_COLUMN_CLASS: Record<number, string> = {
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
  6: 'lg:grid-cols-6',
};

const SM_COLUMN_OPTIONS = [3, 2];
const LG_COLUMN_OPTIONS = [5, 4, 6, 3];
const SM_FALLBACK_COLUMNS = 3;
const LG_FALLBACK_COLUMNS = 4;

function pickColumns(count: number, options: number[], fallback: number): number {
  if (count <= 0) return fallback;
  const fitting = options.find((columns) => count % columns === 0 && columns <= count);
  if (fitting) return fitting;
  const widest = options.filter((columns) => columns <= count);
  return widest.length > 0 ? Math.max(...widest) : fallback;
}

export function statsGridClass(count: number): string {
  const sm = pickColumns(count, SM_COLUMN_OPTIONS, SM_FALLBACK_COLUMNS);
  const lg = pickColumns(count, LG_COLUMN_OPTIONS, LG_FALLBACK_COLUMNS);
  return `grid-cols-2 ${SM_COLUMN_CLASS[sm]} ${LG_COLUMN_CLASS[lg]}`;
}
