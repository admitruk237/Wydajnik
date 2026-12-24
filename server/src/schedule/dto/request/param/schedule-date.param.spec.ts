import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ScheduleDateParam } from './schedule-date.param';

describe('ScheduleDateParam', () => {
  it.each([
    ['2026-06-01', 0],
    ['nope', 1],
  ])('validates %s with %i errors', (date, errorCount) => {
    expect(validateSync(plainToInstance(ScheduleDateParam, { date }))).toHaveLength(errorCount);
  });
});
