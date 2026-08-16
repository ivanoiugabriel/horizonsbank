import { supabase } from "@/lib/supabase";

/**
 * Grants credits to a user using the normalized schema:
 * arena_wallets is keyed on user_id (NOT id), and every grant is logged
 * in arena_transactions with user_id.
 */
export async function grantArenaCredits(
  userId: string,
  amount: number,
  description: string,
): Promise<{ error: string | null; credits?: number }> {
  if (!userId) return { error: "Sesiune invalidă." };
  if (!amount || amount <= 0) return { error: "Valoare invalidă." };

  const { data: wallet, error: readErr } = await supabase
    .from("arena_wallets")
    .select("credits")
    .eq("user_id", userId)
    .maybeSingle();

  if (readErr) return { error: readErr.message };

  const current = Number((wallet as { credits?: number } | null)?.credits ?? 0);
  const next = current + amount;

  const { error: writeErr } = wallet
    ? await supabase.from("arena_wallets").update({ credits: next }).eq("user_id", userId)
    : await supabase.from("arena_wallets").insert({ user_id: userId, credits: next });

  if (writeErr) return { error: writeErr.message };

  const { error: txErr } = await supabase.from("arena_transactions").insert({
    user_id: userId,
    amount,
    description,
    type: "reward",
  });
  if (txErr) console.error("[credits] transaction log failed:", txErr);

  return { error: null, credits: next };
}
