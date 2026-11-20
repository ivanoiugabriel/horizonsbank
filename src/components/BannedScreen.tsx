import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

function diff(target: number) {
  const ms = Math.max(0, target - Date.now());
  const s = Math.floor(ms / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function BannedScreen() {
  const { profile, signOut } = useAuth();
  const until = profile?.banned_until ? new Date(profile.banned_until).getTime() : null;
  const [t, setT] = useState(() => (until ? diff(until) : null));

  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => setT(diff(until)), 1000);
    return () => clearInterval(id);
  }, [until]);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-surface-bar px-6 py-16 text-center">
      <h1 className="font-serif text-5xl font-bold uppercase tracking-[0.15em] text-destructive md:text-8xl">
        Acces Interzis
      </h1>
      <p className="mt-4 font-sans text-xs uppercase tracking-[0.4em] text-destructive">
        Cont Suspendat
      </p>

      {t ? (
        <div className="mt-12 font-sans text-2xl tracking-widest text-primary md:text-5xl">
          {pad(t.d)} Zile : {pad(t.h)} Ore : {pad(t.m)} Min : {pad(t.s)} Sec
        </div>
      ) : (
        <div className="mt-12 font-sans text-2xl tracking-widest text-primary md:text-5xl">
          SUSPENDARE PERMANENTĂ
        </div>
      )}

      <p className="mt-10 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Accesul tău în Horizons Arena este restricționat. Conectează-te pe platforma principală
        Horizons University pentru a-ți verifica Situația Școlară sau pentru a plăti cauțiunea de
        deblocare.
      </p>

      <Button variant="ghost"
        onClick={() => signOut()}
        className="mt-12 rounded-sm border border-border px-6 py-3 font-sans text-xs uppercase tracking-[0.3em] text-muted-foreground transition-colors hover:border-border hover:text-destructive"
      >
        Deconectare
      </Button>
    </div>
  );
}
