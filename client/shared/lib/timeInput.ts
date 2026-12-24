export function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

const MAX_HOUR = 23;

export function completeTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits === '') return '';
  const padded = digits.length <= 2 ? `${digits.padStart(2, '0')}00` : digits.padStart(4, '0');
  const hours = Number(padded.slice(0, 2));
  if (hours > MAX_HOUR) return formatTimeInput(raw);
  return `${padded.slice(0, 2)}:${padded.slice(2)}`;
}
