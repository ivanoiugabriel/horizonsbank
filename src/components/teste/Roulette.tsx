import { requireSignIn } from "@/lib/ssoSession";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { Sparkles, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

type PrizeType = "credits" | "item";
type Prize = {
  id: string;
  name: string;
  stock: number;
  prize_type: PrizeType;
  reward_amount: number | null;
  item_id: string | null;
};

const SECTOR_COLORS = ["var(--primary)", "var(--card)", "var(--primary-hover)", "var(--surface-bar)", "var(--accent-badge)", "var(--muted)"];

const SIZE = 360;
const CENTER = SIZE / 2;
const RADIUS = CENTER - 6;
const LABEL_RADIUS = RADIUS * 0.65;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function slicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polar(cx, cy, r, endDeg);
  const end = polar(cx, cy, r, startDeg);
  const large = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y} Z`;
}

function truncate(s: string, max: number) {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

export function Roulette() {
  const { user, refreshProfile } = useAuth();
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<Prize | null>(null);
  const wheelRef = useRef<SVGGElement>(null);

  const load = async () => {
    const { data, error } = await supabase
      .from("arena_roulette_prizes")
      .select("id, name, stock, prize_type, reward_amount, item_id")
      .gt("stock", 0)
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Eroare ruletă: ${error.message}`);
      return;
    }
    setPrizes((data as Prize[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const spin = async () => {
    if (!requireSignIn(user?.id)) return;
    if (!user || spinning || prizes.length === 0) return;
    setSpinning(true);

    const { data, error } = await supabase.functions.invoke("spin_roulette", { body: { p_user_id: user.id } });

    if (error || (data && data.success === false) || !data || !data.prize) {
      const realError = error?.message || data?.error || "Eroare necunoscută la server.";
      console.error("Roulette Error:", realError, { error, data });
      toast.error("Nu s-a putut juca", { description: realError });
      setSpinning(false);
      return;
    }


    const prize = data.prize as Prize;
    let winIdx = prizes.findIndex((p) => p.id === prize.id);
    if (winIdx < 0) winIdx = 0;

    const sliceAngle = 360 / prizes.length;
    const targetAngle = 360 * 6 + (360 - (winIdx * sliceAngle + sliceAngle / 2));
    setRotation((r) => r + targetAngle);

    setTimeout(() => {
      setWon(prize);
      refreshProfile?.();
      setSpinning(false);
      load();
    }, 5200);
  };


  if (prizes.length === 0) {
    return (
      <section className="rounded-lg border border-border bg-card p-10 text-center">
        <Sparkles className="h-8 w-8 text-primary mx-auto mb-3" />
        <h2 className="font-serif text-2xl text-foreground">Ruleta Horizons</h2>
        <p className="mt-2 text-sm text-muted-foreground">Niciun premiu disponibil momentan.</p>
      </section>
    );
  }

  const sliceAngle = 360 / prizes.length;
  const fontSize = prizes.length > 10 ? 10 : prizes.length > 6 ? 12 : 14;
  const maxChars = prizes.length > 10 ? 10 : prizes.length > 6 ? 13 : 16;

  return (
    <section className="rounded-lg border border-border bg-card p-8">
      <div className="text-center mb-6">
        <p className="font-sans text-[10px] uppercase tracking-[0.4em] text-primary">Horizons Arena</p>
        <h2 className="font-serif text-3xl md:text-4xl text-foreground mt-1">Ruleta Norocului</h2>
      </div>

      <div className="relative mx-auto" style={{ width: SIZE, height: SIZE, maxWidth: "100%" }}>
        {/* Pointer */}
        <div
          className="absolute left-1/2 -translate-x-1/2 -top-2 z-10"
          style={{
            width: 0,
            height: 0,
            borderLeft: "14px solid transparent",
            borderRight: "14px solid transparent",
            borderTop: "24px solid var(--primary)",
          }}
        />
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="w-full h-full rounded-full border-4 border-primary shadow-2xl bg-surface-bar"
        >
          <g
            ref={wheelRef}
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: `${CENTER}px ${CENTER}px`,
              transition: spinning ? "transform 5s cubic-bezier(0.17, 0.67, 0.21, 0.99)" : "none",
            }}
          >
            {prizes.map((p, i) => {
              const start = i * sliceAngle;
              const end = (i + 1) * sliceAngle;
              const mid = start + sliceAngle / 2;
              const color = SECTOR_COLORS[i % SECTOR_COLORS.length];
              const label = truncate(p.name, maxChars);
              // Place text along the radius reading outward from center.
              // Rotate whole frame to `mid`, then translate outward by LABEL_RADIUS.
              // Text is anchored middle/middle so it sits centered at that radial point.
              return (
                <g key={p.id}>
                  <path
                    d={slicePath(CENTER, CENTER, RADIUS, start, end)}
                    fill={color}
                    stroke="var(--border)"
                    strokeWidth={1}
                  />
                  <g transform={`rotate(${mid} ${CENTER} ${CENTER})`}>
                    <text
                      x={CENTER}
                      y={CENTER - LABEL_RADIUS}
                      fill="var(--foreground)"
                      fontFamily="Lato, sans-serif"
                      fontSize={fontSize}
                      fontWeight={600}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      style={{ paintOrder: "stroke", stroke: "var(--surface-bar)", strokeWidth: 2 }}
                    >
                      {label}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Center spin button */}
        <Button variant="ghost"
          onClick={spin}
          disabled={spinning}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 h-20 w-20 rounded-full bg-primary text-primary-foreground font-sans text-sm uppercase tracking-[0.2em] shadow-xl border-4 border-border hover:bg-primary-hover disabled:opacity-70"
        >
          {spinning ? "..." : "SPIN"}
        </Button>
      </div>

      {won && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/80 p-4">
          <div className="relative max-w-md w-full rounded-lg border border-primary bg-card p-8 text-center shadow-2xl">
            <Button variant="ghost"
              onClick={() => setWon(null)}
              className="absolute top-3 right-3 text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </Button>
            <Sparkles className="h-10 w-10 text-primary mx-auto" />
            <p className="mt-3 font-sans text-[10px] uppercase tracking-[0.4em] text-primary">Felicitări!</p>
            <h3 className="font-serif mt-2  text-3xl text-foreground">Ai câștigat</h3>
            <p className="mt-4 font-sans text-2xl text-primary">{won.name}</p>
            {won.prize_type === "credits" && (won.reward_amount ?? 0) > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">+{won.reward_amount} credite adăugate în cont</p>
            )}
            {won.prize_type === "item" && (
              <p className="mt-1 text-sm text-muted-foreground">Item adăugat în inventarul tău</p>
            )}
            <Button variant="ghost"
              onClick={() => setWon(null)}
              className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 font-sans text-xs uppercase tracking-[0.2em] text-primary-foreground hover:bg-primary-hover"
            >
              Continuă
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
