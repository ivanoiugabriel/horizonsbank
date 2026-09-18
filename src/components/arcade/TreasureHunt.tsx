import { useEffect, useState } from "react";
import { Gem, Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const DAILY_TREASURES = 4;

export function TreasureHunt() {
  const { session, loading: authLoading } = useAuth();
  const [found, setFound] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!session?.user) {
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
        .eq("user_id", session.user.id)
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
  }, [session?.user?.id, authLoading]);

  const count = found ?? 0;
  const pct = Math.min(100, (count / DAILY_TREASURES) * 100);

  return (
    <div className="rounded-lg bg-white/5 border border-white/10 p-8 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <Gem className="h-6 w-6 text-[#C6A357]" />
        <h3 className="font-serif text-2xl text-white">Vânătoarea de Comori</h3>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-white/60">
        Explorează întregul ecosistem Horizons (University, Portal, Arena, Card Game). Găsește
        cele 4 insigne aurii ascunse și dă click pe ele pentru a câștiga credite instant.
      </p>

      {loading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-white/55">
          <Loader2 className="h-4 w-4 animate-spin text-[#C6A357]" />
          Se încarcă progresul...
        </div>
      ) : (
        <div className="mt-8">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em]">
            <span className="text-white/45">Progres zilnic</span>
            <span className="font-serif text-[#C6A357]">
              Ai găsit {count} din {DAILY_TREASURES} INSIGNE ZILNICE
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[#C6A357] transition-[width] duration-700 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-5 flex items-center gap-4">
            {Array.from({ length: DAILY_TREASURES }).map((_, i) => (
              <div
                key={i}
                className={`flex h-14 w-14 items-center justify-center rounded-lg border transition-colors ${
                  i < count
                    ? "border-[#C6A357] bg-[#C6A357]/15 text-[#C6A357]"
                    : "border-white/10 bg-white/5 text-white/25"
                }`}
              >
                <Gem className="h-6 w-6" />
              </div>
            ))}
          </div>

          {!session?.user && (
            <p className="mt-6 text-xs text-white/40">
              Conectează-te pentru a-ți urmări progresul zilnic.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
