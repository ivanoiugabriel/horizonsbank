import { useEffect, useState } from "react";
import { Gem } from "lucide-react";
import { toast } from "@/lib/toast";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/LoadingSpinner";

const DAILY_TREASURES = 4;

export function TreasureHunt() {
  const { user, session, loading: authLoading } = useAuth();
  const [found, setFound] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setFound(0);
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const { count, error } = await supabase
        .from("arena_treasure_logs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("claimed_at", todayStart.toISOString());
      if (!active) return;
      if (error) {
        toast.error(`Eroare vânătoare: ${error.message}`);
        setFound(0);
      } else {
        setFound(count ?? 0);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user?.id, authLoading]);

  const count = found ?? 0;
  const pct = Math.min(100, (count / DAILY_TREASURES) * 100);

  return (
    <div className="rounded-lg bg-card border border-border p-8 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <Gem className="h-6 w-6 text-primary" />
        <h3 className="font-serif text-2xl text-foreground">Vânătoarea de Comori</h3>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Explorează întregul ecosistem Horizons (University, Portal, Arena, Card Game). Găsește
        cele 4 insigne aurii ascunse și dă click pe ele pentru a câștiga credite instant.
      </p>

      {loading ? (
        <LoadingSpinner label="Se încarcă progresul..." />
      ) : (
        <div className="mt-8">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em]">
            <span className="text-text-tertiary">Progres zilnic</span>
            <span className="font-sans text-primary">
              Ai găsit {count} din {DAILY_TREASURES} INSIGNE ZILNICE
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-card">
            <div
              className="h-full bg-primary transition-[width] duration-700 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-5 flex items-center gap-4">
            {Array.from({ length: DAILY_TREASURES }).map((_, i) => (
              <div
                key={i}
                className={`flex h-14 w-14 items-center justify-center rounded-lg border transition-colors ${
                  i < count
                    ? "border-primary bg-muted text-primary"
                    : "border-border bg-card text-text-tertiary"
                }`}
              >
                <Gem className="h-6 w-6" />
              </div>
            ))}
          </div>

          {!user && (
            <p className="mt-6 text-xs text-text-tertiary">
              Conectează-te pentru a-ți urmări progresul zilnic.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
