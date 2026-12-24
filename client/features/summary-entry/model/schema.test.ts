import { describe, it, expect } from 'vitest';
import { readTranslator } from '@/testing/readTranslator';
import { createSummaryEntrySchema } from './schema';

describe('createSummaryEntrySchema', () => {
  const schema = createSummaryEntrySchema(readTranslator('validation'));

  it('accepts valid input and parses strings into numbers', () => {
    const result = schema.safeParse({
      totalValue: '1200',
      hoursWorked: '40',
      nightHours: '8',
      managerialHours: '',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.totalValue).toBe(1200);
      expect(result.data.hoursWorked).toBe(40);
      expect(result.data.nightHours).toBe(8);
      expect(result.data.managerialHours).toBe(0);
    }
  });

  it('rejects nightHours greater than hoursWorked', () => {
    const result = schema.safeParse({
      totalValue: '100',
      hoursWorked: '5',
      nightHours: '6',
      managerialHours: '',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a missing hoursWorked', () => {
    const result = schema.safeParse({
      totalValue: '100',
      hoursWorked: '',
      nightHours: '0',
      managerialHours: '',
    });
    expect(result.success).toBe(false);
  });

  it('rejects managerialHours greater than hoursWorked', () => {
    const result = schema.safeParse({
      totalValue: '100',
      hoursWorked: '5',
      nightHours: '0',
      managerialHours: '6',
    });
    expect(result.success).toBe(false);
  });
});
