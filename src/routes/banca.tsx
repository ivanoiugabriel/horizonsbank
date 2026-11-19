import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Transaction } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, Wallet, Wifi } from "lucide-react";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";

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
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Bancă Horizons</h1>
      <p className="mt-1 text-muted-foreground">Contul tău digital de credite studențești.</p>

      {/* CARD */}
      <div className="mt-8 flex justify-center">
        <CreditCard locked={locked} profile={profile} />
      </div>

      {locked ? (
        <Card className="mt-8 border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex items-center gap-3 p-5">
            <Lock className="h-5 w-5 text-amber-500" />
            <p className="text-sm">
              Cererea ta este în curs de aprobare de către Decanat. Accesul la cont este restricționat.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="mt-8 border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle>Istoric tranzacții</CardTitle>
            <CardDescription>Toate creditele câștigate și cheltuite.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {txLoading ? (
              <LoadingSpinner />
            ) : txError ? (
              <p className="py-8 text-center text-sm text-rose-400">
                Eroare la încărcare: {txError}
              </p>
            ) : txs.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="Portofel Gol"
                description="Nu ai efectuat nicio tranzacție recentă."
              />
            ) : (
              <ul className="divide-y divide-white/5">
                {txs.map((t) => {
                  const isEarn = t.type === "earn" || (t.amount ?? 0) > 0;
                  const abs = Math.abs(t.amount ?? 0);
                  return (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-4 border-b border-white/5 px-5 py-4 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-medium text-white">
                          {t.description || (isEarn ? "Credite primite" : "Cheltuială")}
                        </p>
                        <p className="mt-1 text-xs text-white/50">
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
                        className={`font-mono text-base font-semibold tabular-nums ${
                          isEarn ? "text-emerald-400" : "text-white/80"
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
      )}
    </main>
  );
}

function CreditCard({
  locked,
  profile,
}: {
  locked: boolean;
  profile: { full_name: string | null; email: string; credits: number; agency_id: string | null } | null;
}) {
  const [agencyCode, setAgencyCode] = useState<string>("—");
  useEffect(() => {
    if (!profile?.agency_id) return;
    supabase
      .from("agency")
      .select("code")
      .eq("id", profile.agency_id)
      .maybeSingle()
      .then(({ data }) => data && setAgencyCode(data.code));
  }, [profile?.agency_id]);

  return (
    <div
      className={`relative h-56 w-full max-w-md overflow-hidden rounded-2xl p-6 shadow-2xl transition-all duration-500 ${
        locked
          ? "bg-gradient-to-br from-zinc-700 to-zinc-900 grayscale"
          : "bg-gradient-to-br from-[hsl(var(--mh-primary))] via-[hsl(var(--mh-primary-light))] to-[hsl(var(--mh-primary))]"
      }`}
    >
      <div
        className={`absolute -right-20 -top-20 h-56 w-56 rounded-full blur-3xl ${
          locked ? "bg-zinc-500/20" : "bg-[hsl(var(--mh-gold))]/30"
        }`}
      />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className={`text-xs uppercase tracking-widest ${locked ? "text-zinc-400" : "text-[hsl(var(--mh-gold))]"}`}>
              Mine Horizons
            </p>
            <p className="mt-1 text-sm font-medium text-white/80">Credite Horizons</p>
          </div>
          <Wifi className={`h-6 w-6 rotate-90 ${locked ? "text-zinc-400" : "text-[hsl(var(--mh-gold))]"}`} />
        </div>
        <div>
          <p className={`text-3xl font-bold ${locked ? "text-zinc-300" : "text-white"}`}>
            {locked ? "•••• ••••" : `${profile?.credits ?? 0} HC`}
          </p>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/50">Titular</p>
            <p className="text-sm font-medium text-white/90">
              {profile?.full_name ?? profile?.email ?? "Student"}
            </p>
          </div>
          <p
            className={`font-mono text-sm font-semibold ${
              locked ? "text-zinc-400" : "text-[hsl(var(--mh-gold))]"
            }`}
          >
            {agencyCode}
          </p>
        </div>
      </div>
    </div>
  );
}
