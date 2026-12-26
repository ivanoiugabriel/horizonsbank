import { test } from "node:test";
import assert from "node:assert/strict";
import { affiliationLabel, canRunPayroll, GLOBAL_AFFILIATION_ROLES, highestApprovedRole, indicativeEur, leaderboardEligible, monthlyHc, validPayrollMonth, type ResolvedRole } from "./affiliation-rules.ts";
const role = (name: string, level = 5, agency: string | null = null): ResolvedRole => ({ user_id: "u", role: name, level, displayName: name, approval_status: "approved", agency_id: agency });
test("global staff without agencies belong to IUH.Horizons and are excluded", () => {
  for (const name of GLOBAL_AFFILIATION_ROLES) {
    assert.equal(affiliationLabel(role(name), null), "IUH.Horizons");
    assert.equal(leaderboardEligible([role(name), role("student")]), false);
  }
});
test("global leaderboard inclusion requires agency and explicit approved opt-in", () => {
  assert.equal(leaderboardEligible([role("ceo", 120, "a")]), false);
  assert.equal(leaderboardEligible([{ ...role("ceo", 120), show_in_leaderboard: true }]), false);
  assert.equal(leaderboardEligible([{ ...role("ceo", 120, "a"), show_in_leaderboard: true }]), true);
  assert.equal(leaderboardEligible([{ ...role("it", 105, "a"), arena_leaderboard_eligible: true }]), true);
  assert.equal(leaderboardEligible([{ ...role("it", 105, "a"), show_in_leaderboard: true, approval_status: "pending" }]), false);
  assert.equal(leaderboardEligible([role("student")]), true);
});
test("monthly HC is hierarchy times ten, with indicative EUR only", () => {
  for (const [level, hc] of [[120, 1200], [110, 1100], [100, 1000], [80, 800], [45, 450], [5, 50]]) {
    assert.equal(monthlyHc(level!), hc);
    assert.equal(indicativeEur(hc!), level);
  }
});
test("only highest approved role receives compensation, never stacked", () => {
  const best = highestApprovedRole([role("student"), role("rector", 100), { ...role("ceo", 120), approval_status: "pending" }]);
  assert.equal(best?.role, "rector");
  assert.equal(monthlyHc(best?.level ?? 0), 1000);
  assert.equal(highestApprovedRole([]), null);
});
test("monthly payroll requires level 100 and YYYY-MM", () => {
  assert.equal(canRunPayroll(99), false);
  assert.equal(canRunPayroll(100), true);
  assert.equal(validPayrollMonth("2026-12"), true);
  for (const month of ["2026-00", "2026-13", "26-12", "2026-1"]) assert.equal(validPayrollMonth(month), false);
});