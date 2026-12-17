import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Transaction } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, Wallet } from "lucide-react";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";
import { BankActions } from "@/components/BankActions";
import { BankCreditCard } from "@/components/BankCreditCard";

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
  const { user, session, profile, loading } = useAuth();
  const [theme, setTheme] = useState("classic");
  const [simulation, setSimulation] = useState<{ delta: number; txs: Transaction[] }>({ delta: 0, txs: [] });
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    setSimulation({ delta: 0, txs: [] });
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

  useEffect(() => {
    if (!user) return;
    setTxLoading(true);
    setTxError(null);
    supabase
      .from("arena_transactions")
      .select("id, user_id, amount, description, type, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          console.error("[banca] failed to load transactions:", error);
          setTxError(error.message);
        }
        setTxs((data as Transaction[]) ?? []);
        setTxLoading(false);
      });
  }, [user?.id]);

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
            <BankCreditCard locked={locked} theme={theme} balance={profile?.credits ?? 0} name={profile?.full_name ?? profile?.email ?? "Student"} agencyCode={profile?.agency_code ?? "—"} />
          </div>

          {!locked && <BankActions theme={theme} setTheme={saveTheme} balance={(profile?.credits ?? 0) + simulation.delta} onSimulate={(delta, transaction) => setSimulation((prev) => ({ delta: prev.delta + delta, txs: [transaction, ...prev.txs] }))} />}
          {storageError && <p role="status" className="mt-4 text-center text-sm text-muted-foreground">Tema este aplicată, dar nu poate fi salvată pe acest dispozitiv.</p>}
          {simulation.txs.length > 0 && <div className="mx-auto mt-5 max-w-lg rounded-lg border border-border p-4 text-center text-sm">
            <p>Mod demonstrativ • Sold simulat: {(profile?.credits ?? 0) + simulation.delta} HC</p>
            <p className="mt-1 text-muted-foreground">Cardul afișează soldul real. Niciun portofel real nu a fost modificat.</p>
            <button type="button" className="mt-2 text-primary underline" onClick={() => setSimulation({ delta: 0, txs: [] })}>Resetează simularea</button>
          </div>}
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
                {simulation.txs.length > 0 && <div className="border-b border-border p-5"><h3 className="font-serif">Istoric simulat — nesalvat</h3><ul className="mt-2 space-y-2">{simulation.txs.map((tx) => <li key={tx.id} className="flex justify-between gap-4 text-sm"><span>{tx.description}</span><span className="shrink-0 font-bold">{tx.amount > 0 ? "+" : ""}{tx.amount} HC</span></li>)}</ul></div>}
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

