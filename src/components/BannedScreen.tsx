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
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-black px-6 py-16 text-center">
      <h1 className="font-serif text-5xl font-bold uppercase tracking-[0.15em] text-red-600 md:text-8xl">
        Acces Interzis
      </h1>
      <p className="mt-4 font-serif text-xs uppercase tracking-[0.4em] text-red-500/70">
        Cont Suspendat
      </p>

      {t ? (
        <div className="mt-12 font-mono text-2xl tracking-widest text-gold md:text-5xl">
          {pad(t.d)} Zile : {pad(t.h)} Ore : {pad(t.m)} Min : {pad(t.s)} Sec
        </div>
      ) : (
        <div className="mt-12 font-mono text-2xl tracking-widest text-gold md:text-5xl">
          SUSPENDARE PERMANENTĂ
        </div>
      )}

      <p className="mt-10 max-w-xl text-sm leading-relaxed text-white/60">
        Accesul tău în Horizons Arena este restricționat. Conectează-te pe platforma principală
        Horizons University pentru a-ți verifica Situația Școlară sau pentru a plăti cauțiunea de
        deblocare.
      </p>

      <button
        onClick={() => signOut()}
        className="mt-12 rounded-sm border border-white/20 px-6 py-3 font-serif text-xs uppercase tracking-[0.3em] text-white/70 transition-colors hover:border-red-600 hover:text-red-500"
      >
        Deconectare
      </button>
    </div>
  );
}
