import { test } from "node:test";
import assert from "node:assert/strict";
import { canTopUpDirectly, resolveCardTheme, validateHcAmount } from "./bank-rules.ts";

test("HC amounts must be positive and finite", () => {
  for (const amount of [0, -1, NaN, Infinity]) assert.ok(validateHcAmount(amount));
  assert.equal(validateHcAmount(50), null);
});
test("transfer cannot exceed the current balance", () => {
  assert.ok(validateHcAmount(101, 100));
  assert.equal(validateHcAmount(100, 100), null);
});
test("direct top-up requires hierarchy level 95", () => {
  assert.equal(canTopUpDirectly(94), false);
  assert.equal(canTopUpDirectly(95), true);
});
test("agency presets are restricted to their official sector", () => {
  assert.equal(resolveCardTheme("red:ASL:glow").agencyCode, "ASL");
  assert.equal(resolveCardTheme("red:AIA").agencyCode, undefined);
  assert.equal(resolveCardTheme("unknown").sector.id, "classic");
});