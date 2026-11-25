import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPortalRedirectUrl, isSessionExpired, SESSION_DURATION_MS } from "./ssoSession";

test("session lasts exactly 8 hours", () => {
  assert.equal(SESSION_DURATION_MS, 28_800_000);
  const start = 1_000_000;
  assert.equal(isSessionExpired(start, start + SESSION_DURATION_MS - 1), false);
  assert.equal(isSessionExpired(start, start + SESSION_DURATION_MS), true);
});

test("missing start time counts as expired", () => {
  assert.equal(isSessionExpired(0, Date.now()), true);
});

test("normal sign-out returns to the portal without forcing re-authentication", () => {
  const url = new URL(buildPortalRedirectUrl("https://horizons-arena.lovable.app/banca"));
  assert.equal(url.origin, "https://horizons-auth.lovable.app");
  assert.equal(url.searchParams.get("redirect_uri"), "https://horizons-arena.lovable.app/banca");
  assert.equal(url.searchParams.has("force_reauth"), false);
});

test("failed authentication forces fresh credentials and preserves the return path", () => {
  const url = new URL(buildPortalRedirectUrl("https://horizons-arena.lovable.app/profil", true));
  assert.equal(url.searchParams.get("force_reauth"), "1");
  assert.equal(url.searchParams.get("redirect_uri"), "https://horizons-arena.lovable.app/profil");
});
