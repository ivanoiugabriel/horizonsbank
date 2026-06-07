import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Sparkles, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Prize = { id: string; name: string; stock: number };

const SECTOR_COLORS = ["#C6A357", "#112E4E", "#E0C282", "#0A1A2F", "#8B6F2E", "#1E3A5F"];

export function Roulette() {
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<Prize | null>(null);
  const wheelRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const { data, error } = await supabase
      .from("arena_roulette_prizes")
      .select("id, name, stock")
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
    if (spinning || prizes.length === 0) return;
    setSpinning(true);
    const winIdx = Math.floor(Math.random() * prizes.length);
    const winner = prizes[winIdx];
    const sliceAngle = 360 / prizes.length;
    const targetAngle = 360 * 6 + (360 - (winIdx * sliceAngle + sliceAngle / 2));
    const finalRotation = rotation + targetAngle;
    setRotation(finalRotation);

    setTimeout(async () => {
      const { error } = await supabase
        .from("arena_roulette_prizes")
        .update({ stock: winner.stock - 1 })
        .eq("id", winner.id);
      if (error) {
        toast.error(`Actualizare stoc eșuată: ${error.message}`);
      } else {
        setWon(winner);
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
  const gradient = prizes
    .map((_, i) => {
      const color = SECTOR_COLORS[i % SECTOR_COLORS.length];
      const start = i * sliceAngle;
      const end = (i + 1) * sliceAngle;
      return `${color} ${start}deg ${end}deg`;
    })
    .join(", ");

  return (
    <section className="rounded-lg border border-gold/30 bg-midnight/60 p-8">
      <div className="text-center mb-6">
        <p className="font-serif text-[10px] uppercase tracking-[0.4em] text-gold">Horizons Arena</p>
        <h2 className="font-serif text-3xl md:text-4xl text-white mt-1">Ruleta Norocului</h2>
      </div>

      <div className="relative mx-auto" style={{ width: 360, height: 360, maxWidth: "100%" }}>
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
        <div
          ref={wheelRef}
          className="relative w-full h-full rounded-full border-4 border-gold shadow-2xl"
          style={{
            background: `conic-gradient(${gradient})`,
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? "transform 5s cubic-bezier(0.17, 0.67, 0.21, 0.99)" : "none",
          }}
        >
          {prizes.map((p, i) => {
            const angle = i * sliceAngle + sliceAngle / 2;
            return (
              <div
                key={p.id}
                className="absolute left-1/2 top-1/2 origin-left text-white font-serif text-xs md:text-sm font-semibold"
                style={{
                  transform: `rotate(${angle}deg) translateX(40px)`,
                  width: 120,
                  textShadow: "0 1px 2px rgba(0,0,0,.7)",
                }}
              >
                {p.name}
              </div>
            );
          })}
        </div>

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
