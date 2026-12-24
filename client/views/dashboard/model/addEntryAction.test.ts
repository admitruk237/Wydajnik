import { describe, it, expect } from 'vitest';
import { hasAddEntryAction, withoutAction } from './addEntryAction';

describe('addEntryAction', () => {
  it('detects the add-entry action', () => {
    expect(hasAddEntryAction('?action=add-entry')).toBe(true);
  });

  it('ignores other actions and empty queries', () => {
    expect(hasAddEntryAction('?action=other')).toBe(false);
    expect(hasAddEntryAction('')).toBe(false);
  });

  it('removes only the action parameter', () => {
    expect(withoutAction('?action=add-entry&month=2026-11')).toBe('?month=2026-11');
    expect(withoutAction('?action=add-entry')).toBe('');
  });
});
