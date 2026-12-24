import type {
  EMPLOYMENT_TYPES,
  LANGUAGES,
  PAYMENT_TYPES,
  PRODUCTIVITY_MEASURES,
} from '../constants/settings.constants';

export type ProductivityMeasure = (typeof PRODUCTIVITY_MEASURES)[number];
export type PaymentType = (typeof PAYMENT_TYPES)[number];
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type Language = (typeof LANGUAGES)[number];
