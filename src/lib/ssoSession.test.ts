import { test } from "node:test";
import assert from "node:assert/strict";
import { isSessionExpired, SESSION_DURATION_MS } from "./ssoSession";

test("session lasts exactly 8 hours", () => {
  assert.equal(SESSION_DURATION_MS, 28_800_000);
  const start = 1_000_000;
  assert.equal(isSessionExpired(start, start + SESSION_DURATION_MS - 1), false);
  assert.equal(isSessionExpired(start, start + SESSION_DURATION_MS), true);
});

test("missing start time counts as expired", () => {
  assert.equal(isSessionExpired(0, Date.now()), true);
});
