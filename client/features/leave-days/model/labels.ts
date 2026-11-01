import type { LeaveType } from './leaveDays';

export const LEAVE_TYPE_LABEL_KEYS: Record<LeaveType, { add: string; name: string }> = {
  vacation: { add: 'addVacation', name: 'vacation' },
  sick: { add: 'addSick', name: 'sick' },
  childcare: { add: 'addChildcare', name: 'childcare' },
};
