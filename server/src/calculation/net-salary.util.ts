// Approximate gross-to-net calculator for a standard umowa o pracę employee
// in Poland. Deliberately simplified — see docs/superpowers/specs/2026-07-16-
// umowa-o-prace-payroll-formulas-design.md §6 for the accepted simplifications
// (no annual "ulga dla młodych" limit tracking, no joint taxation, standard
// KUP/PPK rate only). This is an orientation figure, not a payroll system.
export const ZUS_RATE = 0.1371;
const PPK_RATE = 0.02;
const HEALTH_INSURANCE_RATE = 0.09;
const STANDARD_MONTHLY_TAX_DEDUCTIBLE_COST = 250; // koszty uzyskania przychodu
const ELEVATED_MONTHLY_TAX_DEDUCTIBLE_COST = 300;
const PIT_RATE = 0.12;
const MONTHLY_TAX_REDUCING_AMOUNT = 300; // kwota zmniejszająca podatek (PIT-2 filed)

export interface NetSalaryOptions {
  isUnder26: boolean;
  ppkEnabled: boolean;
  elevatedTaxCosts: boolean;
}

export function calculateNetSalary(
  gross: number,
  options: NetSalaryOptions,
  sickPay = 0,
): number {
  const socialInsuranceBase = Math.max(0, gross - sickPay);
  const zus = socialInsuranceBase * ZUS_RATE;
  const ppk = options.ppkEnabled ? socialInsuranceBase * PPK_RATE : 0;
  const healthInsurance = (gross - zus) * HEALTH_INSURANCE_RATE;
  const taxDeductibleCost = options.elevatedTaxCosts
    ? ELEVATED_MONTHLY_TAX_DEDUCTIBLE_COST
    : STANDARD_MONTHLY_TAX_DEDUCTIBLE_COST;
  const pitBase = Math.round(gross - zus - taxDeductibleCost);
  const pit = options.isUnder26
    ? 0
    : Math.round(Math.max(0, pitBase * PIT_RATE - MONTHLY_TAX_REDUCING_AMOUNT));
  const net = gross - zus - ppk - healthInsurance - pit;
  return Math.round((net + Number.EPSILON) * 100) / 100;
}
