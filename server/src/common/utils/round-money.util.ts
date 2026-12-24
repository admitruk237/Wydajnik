const CENTS_PER_UNIT = 100;

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * CENTS_PER_UNIT) / CENTS_PER_UNIT;
}
