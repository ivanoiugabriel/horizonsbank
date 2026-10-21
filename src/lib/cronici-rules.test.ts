import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { isContestEligible, canOptIn, rankContest } from './cronici-rules';
describe('Cronici contest rules', () => {
  test('public contest requires both approval and opt-in', () => {
    assert.equal(isContestEligible({ status: 'approved', is_in_contest: true }), true);
    assert.equal(isContestEligible({ status: 'approved', is_in_contest: false }), false);
    assert.equal(isContestEligible({ status: 'pending', is_in_contest: true }), false);
    assert.equal(isContestEligible({ status: 'rejected', is_in_contest: true }), false);
  });
  test('only the creator of an approved story may opt in', () => {
    assert.equal(canOptIn({ status: 'approved', user_id: 'creator' }, 'creator'), true);
    assert.equal(canOptIn({ status: 'pending', user_id: 'creator' }, 'creator'), false);
    assert.equal(canOptIn({ status: 'approved', user_id: 'other' }, 'creator'), false);
  });
  test('ranking excludes non-contest stories before assigning top places', () => {
    const base = { status: 'approved', is_in_contest: true, created_at: '2026-10-21' };
    assert.deepEqual(rankContest([{ ...base, id: 'a', votes: 5 }, { ...base, id: 'b', votes: 10 }, { ...base, id: 'c', votes: 100, is_in_contest: false }]).map(s => s.id), ['b', 'a']);
  });
});
