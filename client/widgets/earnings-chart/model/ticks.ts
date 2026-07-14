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
