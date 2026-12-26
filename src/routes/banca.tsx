import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Transaction } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, Wallet } from "lucide-react";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";
import { BankActions } from "@/components/BankActions";
import { BankCreditCard } from "@/components/BankCreditCard";
import { MonthlyCompensation } from "@/components/MonthlyCompensation";
import { describeError } from "@/lib/toast";

export const Route = createFileRoute("/banca")({
  head: () => ({
    meta: [
      { title: "Bancă — Horizons Arena" },
      { name: "description", content: "Soldul și istoricul tranzacțiilor tale Horizons Arena." },
      { property: "og:title", content: "Bancă — Horizons Arena" },
      { property: "og:description", content: "Soldul și istoricul tranzacțiilor tale Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BancaPage,
});

function BancaPage() {
  const { user, session, profile, loading, refreshProfile } = useAuth();
  const [theme, setTheme] = useState("classic");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    setWalletBalance(null);
    setTheme("classic");
    if (!user?.id) return;
    try { setTheme(localStorage.getItem(`horizons_card_theme_${user.id}`) ?? "classic"); }
    catch { setStorageError(true); }
  }, [user?.id]);
  function saveTheme(value: string) {
    setTheme(value);
    if (!user?.id) return;
    try { localStorage.setItem(`horizons_card_theme_${user.id}`, value); setStorageError(false); }
    catch { setStorageError(true); }
  }
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState<string | null>(null);

  const refreshBank = useCallback(async () => {
    if (!user?.id) return;
    setTxLoading(true);
    setTxError(null);
    try {
      const wallet = await supabase.from("arena_wallets").select("credits").eq("user_id", user.id).maybeSingle();
      const ledger = await supabase.from("arena_transactions")
        .select("id, user_id, amount, description, type, created_at")
        .eq("user_id", user.id).order("created_at", { ascending: false });
      if (!wallet.error) setWalletBalance(Number(wallet.data?.credits ?? 0));
      if (!ledger.error) setTxs((ledger.data as Transaction[]) ?? []);
      if (wallet.error) throw wallet.error;
      if (ledger.error) throw ledger.error;
    } catch (failure) {
      const text = describeError(failure);
      setTxError(text);
      throw new Error(text);
    } finally { setTxLoading(false); }
  }, [user?.id]);

  useEffect(() => {
    void refreshBank().catch(() => undefined);
  }, [refreshBank]);

  async function refreshAfterOperation() {
    // Refresh shared header/profile state even if the bank's own reload fails.
    try { await refreshBank(); }
    finally { await refreshProfile(); }
  }
  const balance = walletBalance ?? profile?.credits ?? 0;

  if (loading) return <LoadingSpinner />;
  if (!session)
    return <div className="p-12 text-center text-muted-foreground">Conectează-te pentru a accesa banca.</div>;

  const locked = profile?.approval_status !== "approved";

  return (
    <main className="min-h-screen">
      <section className="section-navy px-4 py-16 md:py-20">
        <div className="mx-auto max-w-5xl">
          <h1 className="font-serif text-3xl font-bold tracking-normal">Bancă Horizons</h1>
          <p className="mt-1 text-muted-foreground">Contul tău digital de credite studențești.</p>

          <div className="mt-8 flex justify-center">
            <BankCreditCard locked={locked} theme={theme} balance={balance} name={profile?.full_name ?? profile?.email ?? "Student"} agencyCode={profile?.agency_code ?? "—"} />
          </div>

          {!locked && <div className="mt-6">
            {profile?.role_resolution_error ? <p role="alert" className="text-sm text-destructive">{profile.role_resolution_error}</p> : <MonthlyCompensation level={profile?.hierarchy_level ?? 0} roleName={profile?.role_display_name} />}
          </div>}
          {!locked && <BankActions theme={theme} setTheme={saveTheme} balance={balance} onSuccess={refreshAfterOperation} />}
          {storageError && <p role="status" className="mt-4 text-center text-sm text-muted-foreground">Tema este aplicată, dar nu poate fi salvată pe acest dispozitiv.</p>}
          {locked && (
            <Card className="mt-8 border-border bg-accent-badge">
              <CardContent className="flex items-center gap-3 p-5">
                <Lock className="h-5 w-5 text-primary" />
                <p className="text-sm">
                  Cererea ta este în curs de aprobare de către Decanat. Accesul la cont este restricționat.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {!locked && (
        <section className="section-cream px-4 py-16 md:py-20">
          <div className="mx-auto max-w-5xl">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle>Istoric tranzacții</CardTitle>
                <CardDescription>Toate creditele câștigate și cheltuite.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {txLoading ? (
                  <LoadingSpinner />
                ) : txError ? (
                  <p className="py-8 text-center text-sm text-destructive">
                    Eroare la încărcare: {txError}
                  </p>
                ) : txs.length === 0 ? (
                  <EmptyState
                    icon={Wallet}
                    title="Portofel Gol"
                    description="Nu ai efectuat nicio tranzacție recentă."
                  />
                ) : (
                  <ul className="divide-y divide-divider">
                    {txs.map((t) => {
                      const isEarn = t.type === "earn" || (t.amount ?? 0) > 0;
                      const abs = Math.abs(t.amount ?? 0);
                      return (
                        <li
                          key={t.id}
                          className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 last:border-b-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-sans text-sm font-medium text-foreground">
                              {t.description || (isEarn ? "Credite primite" : "Cheltuială")}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {new Date(t.created_at).toLocaleString("ro-RO", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                          <div
                            className={`font-sans text-base font-semibold tabular-nums ${
                              isEarn ? "text-primary" : "text-muted-foreground"
                            }`}
                          >
                            {isEarn ? "+" : "-"} {abs} HC
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      )}
    </main>
  );
}

