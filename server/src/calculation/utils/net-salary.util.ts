import { roundMoney } from '../../common/utils/round-money.util';
import { EMPLOYEE_SOCIAL_INSURANCE_RATE } from '../constants/calculation.constants';

const PENSION_PLAN_RATE = 0.02;
const HEALTH_INSURANCE_RATE = 0.09;
const STANDARD_MONTHLY_TAX_DEDUCTIBLE_COST = 250;
const ELEVATED_MONTHLY_TAX_DEDUCTIBLE_COST = 300;
const INCOME_TAX_RATE = 0.12;
const MONTHLY_TAX_REDUCING_AMOUNT = 300;

export interface NetSalaryOptions {
  isUnder26: boolean;
  ppkEnabled: boolean;
  elevatedTaxCosts: boolean;
}

function calculateIncomeTax(taxBase: number): number {
  return Math.round(Math.max(0, taxBase * INCOME_TAX_RATE - MONTHLY_TAX_REDUCING_AMOUNT));
}

export function calculateNetSalary(gross: number, options: NetSalaryOptions, sickPay = 0): number {
  const socialInsuranceBase = Math.max(0, gross - sickPay);
  const socialInsurance = socialInsuranceBase * EMPLOYEE_SOCIAL_INSURANCE_RATE;
  const pensionPlan = options.ppkEnabled ? socialInsuranceBase * PENSION_PLAN_RATE : 0;
  const healthInsurance = (gross - socialInsurance) * HEALTH_INSURANCE_RATE;
  const taxDeductibleCost = options.elevatedTaxCosts
    ? ELEVATED_MONTHLY_TAX_DEDUCTIBLE_COST
    : STANDARD_MONTHLY_TAX_DEDUCTIBLE_COST;
  const incomeTax = options.isUnder26 ? 0 : calculateIncomeTax(Math.round(gross - socialInsurance - taxDeductibleCost));
  return roundMoney(gross - socialInsurance - pensionPlan - healthInsurance - incomeTax);
}
