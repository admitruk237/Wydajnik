import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { MonthQuery } from './month.query';

describe('MonthQuery', () => {
  it.each([
    [undefined, 0],
    ['2026-06', 0],
    ['2026-13', 1],
    ['nope', 1],
    ['', 1],
  ])('validates %s with %i errors', (month, errorCount) => {
    expect(validateSync(plainToInstance(MonthQuery, { month }))).toHaveLength(errorCount);
  });
});
