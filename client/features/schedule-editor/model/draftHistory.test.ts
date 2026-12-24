import { describe, it, expect } from 'vitest';
import type { ScheduleDay } from '@/entities/schedule';
import {
  beginStroke,
  canUndo,
  createHistory,
  endStroke,
  recordChange,
  replacePresent,
  undo,
} from './draftHistory';

const WORK_DAY: ScheduleDay = {
  date: '2026-07-06',
  dayType: 'work',
  shiftStart: '08:00',
  shiftEnd: '16:00',
  leaveHours: null,
  partialLeaveType: null,
  partialLeaveStart: null,
  partialLeaveEnd: null,
};

const OTHER_DAY: ScheduleDay = { ...WORK_DAY, date: '2026-07-07' };

describe('draftHistory', () => {
  it('records a change as one undo step', () => {
    const history = recordChange(createHistory({}), {
      [WORK_DAY.date]: WORK_DAY,
    });
    expect(canUndo(history)).toBe(true);
    expect(undo(history).present).toEqual({});
  });

  it('ignores a change that leaves the draft equal', () => {
    const history = createHistory({ [WORK_DAY.date]: WORK_DAY });
    expect(recordChange(history, { [WORK_DAY.date]: { ...WORK_DAY } })).toBe(history);
  });

  it('undoes a whole stroke in one step', () => {
    let history = beginStroke(createHistory({}));
    history = replacePresent(history, { [WORK_DAY.date]: WORK_DAY });
    history = replacePresent(history, {
      [WORK_DAY.date]: WORK_DAY,
      [OTHER_DAY.date]: OTHER_DAY,
    });
    history = endStroke(history);
    expect(history.past).toHaveLength(1);
    expect(undo(history).present).toEqual({});
  });

  it('drops a stroke that changed nothing', () => {
    const history = endStroke(beginStroke(createHistory({})));
    expect(canUndo(history)).toBe(false);
  });

  it('keeps the history when there is nothing to undo', () => {
    const history = createHistory({});
    expect(undo(history)).toBe(history);
  });
});
