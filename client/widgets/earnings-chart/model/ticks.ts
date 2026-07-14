let measureCanvas: HTMLCanvasElement | null = null;

export function measureTextWidthPx(text: string, fontSizePx: number): number {
  if (typeof document === 'undefined') return text.length * fontSizePx * 0.6;

  measureCanvas ??= document.createElement('canvas');
  const ctx = measureCanvas.getContext('2d');
  if (!ctx) return text.length * fontSizePx * 0.6;

  ctx.font = `${fontSizePx}px sans-serif`;
  return ctx.measureText(text).width;
}

export function computeMaxTicksForWidth(
  plotWidthPx: number,
  labelWidthPx: number,
  paddingPx: number,
): number {
  if (plotWidthPx <= 0) return 2;
  const minGapPx = labelWidthPx + paddingPx;
  return Math.max(2, Math.floor(plotWidthPx / minGapPx) + 1);
}

export function computeEvenTickIndices(length: number, maxTicks: number): number[] {
  if (length <= 0) return [];
  if (maxTicks <= 1 || length <= maxTicks) {
    return Array.from({ length }, (_, i) => i);
  }

  const lastIndex = length - 1;
  const step = lastIndex / (maxTicks - 1);
  const indices = new Set<number>();
  for (let i = 0; i < maxTicks; i++) {
    indices.add(Math.round(i * step));
  }
  indices.add(lastIndex);

  return Array.from(indices).sort((a, b) => a - b);
}
