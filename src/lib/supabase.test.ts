import { test } from "node:test";
import assert from "node:assert/strict";
import { authClient, supabase } from "./supabase.ts";

test("Gamification uses only its own anon key, never the Auth session", async () => {
  const originalFetch = globalThis.fetch;
  const originalGetSession = authClient.auth.getSession;
  let sessionReads = 0;
  const requests: Request[] = [];
  authClient.auth.getSession = async () => {
    sessionReads++;
    throw new Error("Data requests must not read the Auth session");
  };
  globalThis.fetch = async (input, init) => {
    requests.push(new Request(input, init));
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const { error } = await supabase.from("arena_wallets").select("credits").eq("user_id", "owner-123");
    assert.equal(error, null);
    assert.equal(sessionReads, 0);
    assert.equal(requests.length, 1);
    const request = requests[0];
    assert.ok(request);
    assert.equal(new URL(request.url).origin, "https://aeylraqrtzbszduphcer.supabase.co");
    assert.equal(new URL(request.url).searchParams.get("user_id"), "eq.owner-123");
    assert.equal(request.headers.get("Authorization"), `Bearer ${request.headers.get("apikey")}`);
    const key = request.headers.get("apikey");
    assert.ok(key);
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    assert.equal(payload.ref, "aeylraqrtzbszduphcer");
    assert.equal(payload.role, "anon");
    assert.equal((await supabase.auth.getSession()).data.session, null);
    assert.equal(Reflect.get(supabase.auth, "persistSession"), false);
    assert.equal(Reflect.get(supabase.auth, "autoRefreshToken"), false);
    assert.equal(Reflect.get(supabase.auth, "detectSessionInUrl"), false);
  } finally {
    globalThis.fetch = originalFetch;
    authClient.auth.getSession = originalGetSession;
  }
});