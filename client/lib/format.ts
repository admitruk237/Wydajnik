export function formatCurrency(value: number): string {
  return `${value.toFixed(2)} PLN`;
}

export function formatNumber(value: number | null): string {
  if (value === null) return '—';
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return rounded.toString();
  // Trim trailing zero from two-decimal values like 155.50 -> 155.5
  return rounded.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
}

export function formatHours(value: number): string {
  return value.toFixed(1);
}
