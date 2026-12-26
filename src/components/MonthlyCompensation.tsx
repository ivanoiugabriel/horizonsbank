import { indicativeEur, monthlyHc } from "@/lib/affiliation-rules";

export function MonthlyCompensation({ level, roleName }: { level: number; roleName?: string | null }) {
  const hc = monthlyHc(level);
  return <div className="rounded-md border border-border bg-card p-5">
    <h2 className="font-serif text-xl text-foreground">Salariu / bursă lunară HC</h2>
    <p className="mt-2 font-sans text-lg text-primary">{hc.toLocaleString("ro-RO")} HC · ~{indicativeEur(hc).toLocaleString("ro-RO")} EUR (valoare orientativă în joc)</p>
    <p className="mt-2 text-sm text-muted-foreground">{roleName ?? "Fără rol aprobat"} · nivel {level} × 10 HC. Se aplică doar cel mai înalt rol aprobat, fără cumul.</p>
    <p className="mt-2 text-xs text-muted-foreground">10 HC = 1 EUR, exclusiv orientativ. HC nu pot fi convertite în bani reali și nu pot fi retrase. Suma lunară este calculată, nu o confirmare de plată.</p>
  </div>;
}