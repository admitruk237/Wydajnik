import { describe, it, expect } from 'vitest';
import { readTranslator } from '@/testing/readTranslator';
import { createEntryFormSchema } from './schema';

describe('createEntryFormSchema', () => {
  const schema = createEntryFormSchema(readTranslator('validation'));
  const shift = { totalValue: '1200', startTime: '22:00', endTime: '06:00' };

  it('reads empty managerial hours as zero', () => {
    expect(schema.parse({ ...shift, managerialHours: '' }).managerialHours).toBe(0);
  });

  it('accepts managerial hours up to the whole overnight shift', () => {
    expect(schema.parse({ ...shift, managerialHours: '8' }).managerialHours).toBe(8);
  });

  it.each(['8.5', '-1'])(
    'rejects %s managerial hours for an eight-hour shift',
    (managerialHours) => {
      const result = schema.safeParse({ ...shift, managerialHours });
      expect(result.error?.issues[0].path).toEqual(['managerialHours']);
    }
  );
});
