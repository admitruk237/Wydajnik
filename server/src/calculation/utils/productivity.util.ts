import type { DailyInput } from '../types/calculation.types';

type ProductivityInput = Pick<DailyInput, 'totalValue' | 'hoursWorked' | 'managerialHours'>;

export function computeProductiveHours({
  hoursWorked,
  managerialHours,
}: Omit<ProductivityInput, 'totalValue'>): number {
  return hoursWorked - managerialHours;
}

export function computeProductivity(input: ProductivityInput): number | null {
  const productiveHours = computeProductiveHours(input);
  return productiveHours > 0 ? input.totalValue / productiveHours : null;
}
