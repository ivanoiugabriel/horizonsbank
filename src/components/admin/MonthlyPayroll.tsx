import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Transaction } from "@/lib/supabase";
import { canRunPayroll, validPayrollMonth } from "@/lib/affiliation-rules";
import { toast, describeError } from "@/lib/toast";
import { MonthlyCompensation } from "@/components/MonthlyCompensation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MonthlyPayroll({ onSuccess }: { onSuccess: () => Promise<void> }) {
  const { user, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [month, setMonth] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [ledger, setLedger] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const inFlight = useRef(false);
  useEffect(() => { const d = new Date(); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); }, []);
  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !canRunPayroll(profile?.hierarchy_level ?? 0) || inFlight.current) return;
    if (!validPayrollMonth(month)) { setError("Selectează luna în format YYYY-MM."); return; }
    inFlight.current = true; setBusy(true); setError(null); setResult(null);
    try {
      const { data, error: rpcError } = await supabase.rpc("run_monthly_stipend_payroll", { p_caller_id: user.id, p_run_month: month });
      if (rpcError) throw rpcError;
      const summary = Array.isArray(data) ? data[0] : data;
      if (!summary || !Number.isFinite(Number(summary.paid_users_count)) || !Number.isFinite(Number(summary.total_hc_disbursed))) throw new Error("Răspunsul statului lunar nu conține totalurile așteptate. Verifică plățile înainte de a relua.");
      const text = `Stat lunar ${month}: ${Number(summary.paid_users_count).toLocaleString("ro-RO")} utilizatori plătiți · ${Number(summary.total_hc_disbursed).toLocaleString("ro-RO")} HC distribuite.`;
      setResult(text); toast.success(text);
      try {
        const wallet = await supabase.from("arena_wallets").select("credits").eq("user_id", user.id).maybeSingle();
        if (wallet.error) throw wallet.error;
        setBalance(Number(wallet.data?.credits ?? 0));
        const tx = await supabase.from("arena_transactions").select("id, user_id, amount, description, type, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5);
        if (tx.error) throw tx.error;
        setLedger((tx.data ?? []) as Transaction[]);
        await onSuccess();
      } catch (failure) { setError(`Statul a fost rulat, dar reîncărcarea a eșuat: ${describeError(failure)}`); }
      finally { await refreshProfile(); await queryClient.invalidateQueries({ queryKey: ["arena", "leaderboard"] }); }
    } catch (failure) { const text = describeError(failure); setError(text); toast.error(text); }
    finally { inFlight.current = false; setBusy(false); }
  }
  if (!canRunPayroll(profile?.hierarchy_level ?? 0)) return null;
  return <div className="mb-6 space-y-4">
    <MonthlyCompensation level={profile?.hierarchy_level ?? 0} roleName={profile?.role_display_name} />
    <form onSubmit={run} className="rounded-md border border-border bg-card p-5">
      <h2 className="font-serif text-xl text-foreground">Stat lunar HC</h2>
      <p className="mt-2 text-sm text-muted-foreground">Distribuie salariul / bursa pentru cel mai înalt rol aprobat al fiecărui utilizator. Autorizarea și prevenirea plăților duplicate sunt responsabilitatea serviciului de stat lunar.</p>
      <div className="mt-4 flex flex-wrap items-end gap-4"><div><Label htmlFor="payroll-month">Luna statului HC</Label><Input id="payroll-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} required disabled={busy} /></div>
        <Button type="submit" disabled={busy || !validPayrollMonth(month)}>{busy ? "Se rulează…" : "Rulează stat lunar HC"}</Button></div>
      {result && <p role="status" className="mt-3 text-sm text-primary">{result}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {balance !== null && <p className="mt-3 text-sm text-foreground">Soldul tău actualizat: {balance.toLocaleString("ro-RO")} HC</p>}
      {ledger.length > 0 && <div className="mt-4"><h3 className="font-serif text-lg">Tranzacțiile tale recente</h3><ul className="divide-y divide-divider">{ledger.map((tx) => <li key={tx.id} className="flex justify-between gap-3 py-2 text-sm"><span>{tx.description}</span><span className="shrink-0 text-primary">{tx.amount.toLocaleString("ro-RO")} HC</span></li>)}</ul></div>}
    </form>
  </div>;
}