import { test } from "node:test";
import assert from "node:assert/strict";
import { bankRpcRequest, canTopUpDirectly, resolveCardTheme, validateHcAmount } from "./bank-rules.ts";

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
const operation = { userId: "sender", level: 95, amount: 50, balance: 100, note: "  Bonus  " };
test("top-up RPC defaults to the caller's wallet", () => {
  assert.deepEqual(bankRpcRequest({ ...operation, action: "add" }), {
    name: "bank_admin_topup_hc", args: { p_caller_id: "sender", p_target_user: "sender", p_amount: 50, p_description: "Bonus" },
  });
});
test("top-up RPC allows selecting another target", () => {
  assert.equal(bankRpcRequest({ ...operation, action: "add", targetUserId: "recipient" }).args.p_target_user, "recipient");
});
test("students cannot request direct minting", () => {
  assert.throws(() => bankRpcRequest({ ...operation, action: "add", level: 94 }), /Rectorului/);
});
test("transfer RPC uses the selected username and explicit sender", () => {
  assert.deepEqual(bankRpcRequest({ ...operation, action: "send", targetUserId: "recipient", username: "student" }), {
    name: "bank_transfer_hc_by_username", args: { p_sender_id: "sender", p_recipient_username: "student", p_amount: 50, p_note: "Bonus" },
  });
});
test("transfer requires a username and excludes self-transfer", () => {
  assert.throws(() => bankRpcRequest({ ...operation, action: "send" }), /username/);
  assert.throws(() => bankRpcRequest({ ...operation, action: "send", username: "sender", targetUserId: "sender" }), /tine/);
});
test("RPC requests reject missing identity, invalid amounts and overdrafts", () => {
  assert.throws(() => bankRpcRequest({ ...operation, action: "add", userId: "" }), /Conectează/);
  assert.throws(() => bankRpcRequest({ ...operation, action: "add", amount: 0 }), /zero/);
  assert.throws(() => bankRpcRequest({ ...operation, action: "send", amount: 101, username: "student" }), /Sold insuficient/);
});
