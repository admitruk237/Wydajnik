import type { LeaveType } from './leaveDays';

export interface LeaveAvailability {
  isContractEmployment: boolean;
  agencyPaysVacation: boolean;
  agencyPaysSickLeave: boolean;
}

const CONTRACT_LEAVE_TYPES: LeaveType[] = ['vacation', 'sick', 'childcare', 'force_majeure'];

export function availableLeaveTypes(availability: LeaveAvailability): LeaveType[] {
  if (availability.isContractEmployment) return CONTRACT_LEAVE_TYPES;
  const types: LeaveType[] = [];
  if (availability.agencyPaysVacation) types.push('vacation');
  if (availability.agencyPaysSickLeave) types.push('sick');
  return types;
}
