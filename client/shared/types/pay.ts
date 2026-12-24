export type PaymentType = 'per_hour' | 'per_package';

export interface Threshold {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}
