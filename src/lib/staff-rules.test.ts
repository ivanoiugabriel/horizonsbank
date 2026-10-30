import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleTabs, canTransferHc, canAddDosar, inScope } from "./staff-rules.ts";

test("tabs per level", () => {
  assert.deepEqual(visibleTabs(59), []);
  assert.deepEqual(visibleTabs(60), ["economie", "tichete"]);
  assert.deepEqual(visibleTabs(80), ["economie", "cronici", "tichete"]);
  assert.deepEqual(visibleTabs(90), ["economie", "cronici", "arcade", "tichete"]);
});

test("HC transfer only from level 95", () => {
  assert.equal(canTransferHc(90), false);
  assert.equal(canTransferHc(95), true);
});

test("dosar sanctions from level 80", () => {
  assert.equal(canAddDosar(70), false);
  assert.equal(canAddDosar(80), true);
});

test("local staff limited to own agency", () => {
  assert.equal(inScope(80, "a", "b"), false);
  assert.equal(inScope(80, "a", "a"), true);
  assert.equal(inScope(60, null, null), false);
  assert.equal(inScope(90, "a", "b"), true);
});
