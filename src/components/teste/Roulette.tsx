import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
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

const SECTOR_COLORS = ["#C6A357", "#112E4E", "#E0C282", "#0A1A2F", "#8B6F2E", "#1E3A5F"];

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
  const { refreshProfile } = useAuth();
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

  const grantReward = async (winner: Prize): Promise<boolean> => {
    if (winner.prize_type === "credits") {
      const amount = winner.reward_amount ?? 0;
      if (amount <= 0) {
        toast.error("Premiu invalid: valoare 0.");
        return false;
      }
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) {
        toast.error("Sesiune invalidă.");
        return false;
      }
      const { error } = await supabase.rpc("process_reward", {
        p_user_id: uid,
        p_amount: amount,
        p_description: `Roulette Win: ${winner.name}`,
      });
      if (error) {
        console.error("process_reward failed:", error);
        toast.error("Eroare la acordarea premiului.");
        return false;
      }
      toast.success(`+${amount} credite! 🎉`);
      return true;
    } else {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) {
        toast.error("Sesiune invalidă.");
        return false;
      }
      if (!winner.item_id) {
        toast.error("Premiu invalid: lipsește item-ul.");
        return false;
      }
      const { error } = await supabase.from("arena_inventory").insert({
        user_id: uid,
        item_id: winner.item_id,
      });
      if (error) {
        toast.error(`Adăugare inventar eșuată: ${error.message}`);
        return false;
      }
      toast.success(`Ai primit: ${winner.name} 🎁`);
      return true;
    }
  };

  const spin = async () => {
    if (spinning || prizes.length === 0) return;
    setSpinning(true);
    const winIdx = Math.floor(Math.random() * prizes.length);
    const winner = prizes[winIdx];
    const sliceAngle = 360 / prizes.length;
    const targetAngle = 360 * 6 + (360 - (winIdx * sliceAngle + sliceAngle / 2));
    const finalRotation = rotation + targetAngle;
    setRotation(finalRotation);

    setTimeout(async () => {
      const ok = await grantReward(winner);
      if (ok) {
        setWon(winner);
        refreshProfile?.();
      }
      setSpinning(false);
      load();
    }, 5200);
  };

  if (prizes.length === 0) {
    return (
      <section className="rounded-lg border border-white/10 bg-midnight/60 p-10 text-center">
        <Sparkles className="h-8 w-8 text-gold mx-auto mb-3" />
        <h2 className="font-serif text-2xl text-white">Ruleta Horizons</h2>
        <p className="mt-2 text-sm text-white/50">Niciun premiu disponibil momentan.</p>
      </section>
    );
  }

  const sliceAngle = 360 / prizes.length;
  const fontSize = prizes.length > 10 ? 10 : prizes.length > 6 ? 12 : 14;
  const maxChars = prizes.length > 10 ? 10 : prizes.length > 6 ? 13 : 16;

  return (
    <section className="rounded-lg border border-gold/30 bg-midnight/60 p-8">
      <div className="text-center mb-6">
        <p className="font-serif text-[10px] uppercase tracking-[0.4em] text-gold">Horizons Arena</p>
        <h2 className="font-serif text-3xl md:text-4xl text-white mt-1">Ruleta Norocului</h2>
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
            borderTop: "24px solid #C6A357",
          }}
        />
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="w-full h-full rounded-full border-4 border-gold shadow-2xl bg-midnight-deep"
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
                    stroke="rgba(0,0,0,0.25)"
                    strokeWidth={1}
                  />
                  <g transform={`rotate(${mid} ${CENTER} ${CENTER})`}>
                    <text
                      x={CENTER}
                      y={CENTER - LABEL_RADIUS}
                      fill="#fff"
                      fontFamily="'Playfair Display', serif"
                      fontSize={fontSize}
                      fontWeight={600}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      style={{ paintOrder: "stroke", stroke: "rgba(0,0,0,0.7)", strokeWidth: 2 }}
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
        <button
          onClick={spin}
          disabled={spinning}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 h-20 w-20 rounded-full bg-gold text-midnight-deep font-serif text-sm uppercase tracking-[0.2em] shadow-xl border-4 border-midnight-deep hover:bg-gold-light disabled:opacity-70"
        >
          {spinning ? "..." : "SPIN"}
        </button>
      </div>

      {won && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative max-w-md w-full rounded-lg border border-gold bg-midnight p-8 text-center shadow-2xl">
            <button
              onClick={() => setWon(null)}
              className="absolute top-3 right-3 text-white/60 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <Sparkles className="h-10 w-10 text-gold mx-auto" />
            <p className="mt-3 font-serif text-[10px] uppercase tracking-[0.4em] text-gold">Felicitări!</p>
            <h3 className="mt-2 font-serif text-3xl text-white">Ai câștigat</h3>
            <p className="mt-4 font-serif text-2xl text-gold">{won.name}</p>
            {won.prize_type === "credits" && (won.reward_amount ?? 0) > 0 && (
              <p className="mt-1 text-sm text-white/70">+{won.reward_amount} credite adăugate în cont</p>
            )}
            {won.prize_type === "item" && (
              <p className="mt-1 text-sm text-white/70">Item adăugat în inventarul tău</p>
            )}
            <button
              onClick={() => setWon(null)}
              className="mt-6 inline-flex items-center justify-center rounded-md bg-gold px-6 py-2.5 font-serif text-xs uppercase tracking-[0.2em] text-midnight-deep hover:bg-gold-light"
            >
              Continuă
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
