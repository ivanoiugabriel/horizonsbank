import { Wifi } from "lucide-react";
import { resolveCardTheme } from "@/lib/bank-rules";

export function BankCreditCard({ theme, balance, name, agencyCode, locked = false }: {
  theme: string; balance: number; name: string; agencyCode: string; locked?: boolean;
}) {
  const chosen = resolveCardTheme(theme);
  return (
    <div className={`bank-credit-card ${locked ? "grayscale" : ""}`} data-sector={chosen.sector.id} data-glow={chosen.glow}>
      <div className="bank-card-orbit" aria-hidden="true" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div><p className="bank-card-gold font-serif text-sm tracking-widest">MINE HORIZONS</p>
            <p className="mt-1 font-sans text-sm">Credite Horizons</p></div>
          <Wifi className="bank-card-gold h-6 w-6 rotate-90" aria-hidden="true" />
        </div>
        <p className="font-sans text-3xl font-bold tabular-nums">{locked ? "•••• ••••" : `${balance.toLocaleString("ro-RO")} HC`}</p>
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0"><p className="text-[10px] uppercase tracking-widest">Titular</p>
            <p className="truncate font-sans text-sm font-bold">{name}</p></div>
          <p className="bank-card-gold shrink-0 font-sans text-sm font-bold">{chosen.agencyCode ?? agencyCode}</p>
        </div>
      </div>
    </div>
  );
}