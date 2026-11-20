import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { Bug, Gamepad2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { supabase } from "@/lib/supabase";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";

type BugRow = {
  id: string;
  text_complet: string;
  cuvant_gresit: string;
};

const ROUND_SECONDS = 15;
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function SpotTheBug() {
  const [bugs, setBugs] = useState<BugRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("arena_spot_bugs")
        .select("id, text_complet, cuvant_gresit")
        .eq("is_active", true);
      if (!active) return;
      if (error) toast.error(`Eroare joc: ${error.message}`);
      else setBugs((data as BugRow[]) ?? []);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!started) return;
    setLeft(ROUND_SECONDS);
    timer.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) return 0;
        return s - 1;
      });
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [started, index]);

  useEffect(() => {
    if (started && left === 0 && !found) {
      toast.error("Timpul a expirat!");
      next();
    }
  }, [left, started, found]);

  const current = bugs[index];

  const next = () => {
    setFound(null);
    setWrong(null);
    if (index + 1 >= bugs.length) {
      setStarted(false);
      setIndex(0);
      return;
    }
    setIndex((i) => i + 1);
  };

  const click = (word: string, key: string) => {
    if (!current || found) return;
    if (norm(word) === norm(current.cuvant_gresit)) {
      setFound(key);
      toast.success("Corect! Ai găsit eroarea.");
      setTimeout(next, 1100);
    } else {
      setWrong(key);
      setTimeout(() => setWrong(null), 500);
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-6 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-primary">
        <Bug className="h-5 w-5" />
        <h3 className="font-serif text-xl text-foreground">Detectivul de Erori</h3>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : bugs.length === 0 ? (
        <EmptyState icon={Gamepad2} title="Niciun joc activ" description="Revino mai târziu pentru noi provocări." />
      ) : !started ? (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            Găsește cuvântul greșit din text în mai puțin de {ROUND_SECONDS} secunde.
          </p>
          <Button variant="ghost"
            onClick={() => {
              setIndex(0);
              setStarted(true);
            }}
            className="mt-6 w-full rounded-md bg-primary px-5 py-2.5 font-sans text-xs uppercase tracking-[0.25em] text-primary-foreground transition-opacity hover:opacity-90"
          >
            Start Joc
          </Button>
        </>
      ) : (
        <>
          <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-card">
            <div
              className="h-full bg-primary transition-[width] duration-1000 ease-linear"
              style={{ width: `${(left / ROUND_SECONDS) * 100}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-text-tertiary">
            <span>
              Runda {index + 1} / {bugs.length}
            </span>
            <span>{left}s</span>
          </div>

          <p className="mt-5 leading-loose text-muted-foreground">
            {(current?.text_complet ?? "").split(/(\s+)/).map((token, i) => {
              if (!token.trim()) return <span key={i}>{token}</span>;
              const key = `${index}-${i}`;
              return (
                <span
                  key={key}
                  onClick={() => click(token, key)}
                  className={`cursor-pointer rounded px-1 transition-colors ${
                    found === key
                      ? "bg-accent-badge text-primary"
                      : wrong === key
                        ? "bg-muted text-destructive"
                        : "hover:bg-muted hover:text-primary"
                  }`}
                >
                  {token}
                </span>
              );
            })}
          </p>
        </>
      )}
    </div>
  );
}
