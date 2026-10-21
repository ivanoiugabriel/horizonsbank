import { describe, expect, test } from 'bun:test';
import { isContestEligible, canOptIn, rankContest } from './cronici-rules';
describe('Cronici contest rules', () => {
  test('public contest requires both approval and opt-in', () => {
    expect(isContestEligible({ status: 'approved', is_in_contest: true })).toBe(true);
    expect(isContestEligible({ status: 'approved', is_in_contest: false })).toBe(false);
    expect(isContestEligible({ status: 'pending', is_in_contest: true })).toBe(false);
    expect(isContestEligible({ status: 'rejected', is_in_contest: true })).toBe(false);
  });
  test('only the creator of an approved story may opt in', () => {
    expect(canOptIn({ status: 'approved', user_id: 'creator' }, 'creator')).toBe(true);
    expect(canOptIn({ status: 'pending', user_id: 'creator' }, 'creator')).toBe(false);
    expect(canOptIn({ status: 'approved', user_id: 'other' }, 'creator')).toBe(false);
  });
  test('ranking excludes non-contest stories before assigning top places', () => {
    const base = { status: 'approved', is_in_contest: true, created_at: '2026-10-21' };
    expect(rankContest([{ ...base, id: 'a', votes: 5 }, { ...base, id: 'b', votes: 10 }, { ...base, id: 'c', votes: 100, is_in_contest: false }]).map(s => s.id)).toEqual(['b', 'a']);
  });
});
