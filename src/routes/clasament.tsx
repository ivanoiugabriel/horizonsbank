import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Crown, Medal, Trophy, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/clasament")({
  head: () => ({
    meta: [
      { title: "Clasament Arena | Horizons Arena" },
      {
        name: "description",
        content:
          "Clasamentul oficial Horizons Arena: cei mai bogați jucători din ecosistem, ordonați după creditele depremiate în arena_wallets.",
      },
      { property: "og:title", content: "Clasament Arena" },
      {
        property: "og:description",
        content: "Top 50 jucători Horizons Arena, ordonați după totalul de credite.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Clasament Arena" },
      {
        name: "twitter:description",
        content: "Top 50 jucători Horizons Arena, ordonați după totalul de credite.",
      },
    ],
  }),
  component: ClasamentPage,
});

type LeaderboardRow = {
  user_id: string;
  credits: number;
  username: string | null;
  horizon_id: number | null;
};

const LEADERBOARD_QUERY_KEY = ["arena", "leaderboard"] as const;

async function fetchLeaderboard(): Promise<LeaderboardRow[]> {
  // Sursa de adevăr pentru sold este arena_wallets.credits.
  const { data, error } = await supabase
    .from("arena_wallets")
    .select(
      `
        credits,
        user_id,
        profiles!inner (
          username,
          horizon_id
        )
      `,
    )
    .order("credits", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Clasament: interogare cu join eșuată", error);
    throw new Error(error.message);
  }

  type ProfileJoin = { username?: string | null; horizon_id?: number | null };
  type JoinRow = {
    credits: number | null;
    user_id: string;
    // Un one-to-one poate veni ca obiect, iar uneori ca array.
    profiles?: ProfileJoin | ProfileJoin[] | null;
  };

  const rows = ((data as unknown as JoinRow[]) ?? []).map((row) => {
    const profileData = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;

    return {
      user_id: row.user_id,
      credits: Number(row.credits ?? 0),
      username: profileData?.username ?? null,
      horizon_id: profileData?.horizon_id ?? null,
    };
  });

  // Dacă join-ul RLS nu returneazăProfiles, completăm secvențial din profiles.
  if (rows.length > 0 && rows.every((row) => row.username === null && row.horizon_id === null)) {
    const ids = rows.map((row) => row.user_id);
    const { data: profileRows, error: profileErr } = await supabase
      .from("profiles")
      .select("user_id, username, horizon_id")
      .in("user_id", ids);

    if (profileErr) {
      console.error("Clasament: completarea profilelor a eșuat", profileErr);
    } else {
      const byId = new Map(
        ((profileRows as { user_id: string; username?: string | null; horizon_id?: number | null }[]) ?? []).map(
          (p) => [p.user_id, p],
        ),
      );
      for (const row of rows) {
        const p = byId.get(row.user_id);
        if (p) {
          row.username = p.username ?? null;
          row.horizon_id = p.horizon_id ?? null;
        }
      }
    }
  }

  return rows;
}

function formatCredits(value: number) {
  return `${value.toLocaleString("ro-RO")} HC`;
}

function displayName(row: LeaderboardRow) {
  const username = row.username?.trim();
  if (username) return username;
  if (row.horizon_id !== null) return `#${row.horizon_id}`;
  return "Jucător Necunoscut";
}

const RANK_STYLES: Record<
  number,
  { row: string; badge: string; icon: typeof Crown; label: string }
> = {
  1: {
    row: "border-border bg-muted shadow-primary-glow",
    badge: "border-primary bg-primary text-primary-foreground",
    icon: Crown,
    label: "Locul 1",
  },
  2: {
    row: "border-border bg-card",
    badge: "border-border bg-card text-foreground",
    icon: Medal,
    label: "Locul 2",
  },
  3: {
    row: "border-border bg-accent-badge",
    badge: "border-border bg-accent-badge text-primary",
    icon: Medal,
    label: "Locul 3",
  },
};

function ClasamentPage() {
  const { session, profile } = useAuth();
  const currentUserId = session?.user?.id;

  const { data, isPending, isError, error, refetch, isRefetching } = useQuery({
    queryKey: LEADERBOARD_QUERY_KEY,
    queryFn: fetchLeaderboard,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: true,
  });

  const rows = data ?? [];
  const myRank = currentUserId ? rows.findIndex((r) => r.user_id === currentUserId) + 1 : 0;
  const myCredits = profile?.credits ?? rows.find((r) => r.user_id === currentUserId)?.credits ?? 0;

  return (
    <main className="min-h-screen">
      <section className="section-navy px-4 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-4xl text-center">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-muted text-primary">
            <Trophy className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-4xl font-semibold tracking-wide text-primary sm:text-5xl">
            Clasament Arena
          </h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Cei mai bogați jucători din ecosistem.
          </p>
        </div>
      </section>

      <section className="section-cream px-4 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-4xl">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
          {isPending ? (
            <LeaderboardSkeleton />
          ) : isError ? (
            <div className="flex flex-col items-center gap-4 px-4 py-16 text-center">
              <p className="font-sans text-lg text-foreground">Clasamentul nu a putut fi încărcat.</p>
              <p className="max-w-md text-sm text-muted-foreground">
                {error?.message || "A apărut o problemă la comunicarea cu serverul."}
              </p>
              <Button
                onClick={() => refetch()}
                className="border border-primary bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                Încearcă din nou
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
              <Users className="h-8 w-8 text-primary" />
              <p className="font-sans text-lg text-foreground">Nimeni nu apare încă în clasament.</p>
              <p className="text-sm text-muted-foreground">
                Clasamentul se completează pe măsură ce jucătorii adună credite.
              </p>
            </div>
          ) : (
            <ol className="space-y-2">
              {rows.map((row, index) => {
                const rank = index + 1;
                const style = RANK_STYLES[rank];
                const Icon = style?.icon ?? Trophy;
                const isMe = row.user_id === currentUserId;

                return (
                  <li
                    key={row.user_id}
                    className={[
                      "flex items-center gap-3 rounded-lg border px-3 py-3 transition-colors sm:gap-4 sm:px-4",
                      style
                        ? style.row
                        : "border-border bg-card hover:border-border hover:bg-card",
                      isMe && !style ? "border-border bg-card" : "",
                    ].join(" ")}
                  >
                    {/* Rank */}
                    <span
                      className={[
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold",
                        style
                          ? style.badge
                          : "border-border bg-card text-muted-foreground",
                      ].join(" ")}
                    >
                      {rank}
                    </span>

                    {/* Player */}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate font-sans text-base text-foreground">
                        <span className="truncate">{displayName(row)}</span>
                        {isMe && (
                          <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-widest text-primary">
                            Tu
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-text-tertiary">
                        {`Locul ${rank}`}
                        {row.horizon_id !== null ? ` • Horizon ID ${row.horizon_id}` : ""}
                      </p>
                    </div>

                    {/* Score */}
                    <div className="flex shrink-0 items-center gap-2">
                      <Icon
                        className={`h-4 w-4 ${style ? "text-primary" : "text-text-tertiary"}`}
                        aria-hidden
                      />
                      <span
                        className={`font-sans text-base tabular-nums sm:text-lg ${
                          style ? "text-primary" : "text-primary"
                        }`}
                      >
                        {formatCredits(row.credits)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Positioned summary for the signed-in user */}
        {session?.user && !isPending && !isError && rows.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4">
            <p className="font-sans text-sm text-muted-foreground">
              {myRank > 0
                ? `Ești pe locul ${myRank} din ${rows.length} jucători afișați.`
                : "Nu aparești încă în top 50. Continuă să acumulezi credite."}
            </p>
            <p className="font-sans text-lg text-primary">{formatCredits(myCredits)}</p>
          </div>
        )}

        {rows.length > 0 && (
          <p className="mt-4 text-center text-[11px] uppercase tracking-[0.2em] text-text-tertiary">
            {isRefetching ? "Se reîncarcă…" : "Actualizat automat · Top 50 jucători"}
          </p>
        )}
        </div>
      </section>
    </main>
  );
}

function LeaderboardSkeleton() {
  return (
    <ol className="space-y-2" aria-busy="true" aria-label="Se încarcă clasamentul">
      {Array.from({ length: 10 }).map((_, i) => (
        <li
          key={i}
          className="flex items-center gap-4 rounded-lg border border-border bg-card px-4 py-3"
        >
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-3 w-24 max-w-full" />
          </div>
          <Skeleton className="h-5 w-20 shrink-0" />
        </li>
      ))}
    </ol>
  );
}
