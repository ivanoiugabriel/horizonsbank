import { useEffect, useRef, useState } from "react";
import { Palette, Plus, Send } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { CARD_SECTORS, bankRpcRequest, canTopUpDirectly, resolveCardTheme } from "@/lib/bank-rules";
import { describeError, toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BankCreditCard } from "@/components/BankCreditCard";

type Recipient = { user_id: string; username: string | null; full_name: string | null; agencyCode: string };
export function BankActions({ theme, setTheme, balance, onSuccess }: {
  theme: string; setTheme: (theme: string) => void; balance: number;
  onSuccess: () => Promise<void>;
}) {
  const { user, profile } = useAuth();
  const [modal, setModal] = useState<"add" | "send" | "design" | null>(null);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const chosen = resolveCardTheme(theme);
  const direct = canTopUpDirectly(profile?.hierarchy_level ?? 0);

  useEffect(() => {
    if (!user || !(modal === "send" || (modal === "add" && direct))) return;
    const term = query.trim().replace(/[%_(),.]/g, "").slice(0, 80);
    if (term.length < 2) { setRecipients([]); setSearching(false); return; }
    let active = true;
    setSearching(true);
    setRecipients([]);
    setError(null);
    const timer = setTimeout(async () => {
      try {
        let result = await supabase.from("profiles").select("user_id, username, full_name")
          .neq("user_id", user.id).ilike("username", `%${term}%`).limit(8);
        if (result.error) throw result.error;
        if (!result.data?.length) {
          result = await supabase.from("profiles").select("user_id, username, full_name")
            .neq("user_id", user.id).or(`full_name.ilike.%${term}%,email.ilike.%${term}%`).limit(8);
          if (result.error) throw result.error;
        }
        const rows = (result.data ?? []) as Omit<Recipient, "agencyCode">[];
        const items: Recipient[] = [];
        for (const row of rows) {
          const role = await supabase.from("user_roles").select("agency_id").eq("user_id", row.user_id)
            .eq("approval_status", "approved").limit(1).maybeSingle();
          if (role.error) throw role.error;
          let agencyCode = "—";
          if (role.data?.agency_id) {
            const agency = await supabase.from("agency").select("code").eq("id", role.data.agency_id).maybeSingle();
            if (agency.error) throw agency.error;
            agencyCode = agency.data?.code ?? "—";
          }
          items.push({ ...row, agencyCode });
        }
        if (active) setRecipients(items);
      } catch { if (active) setError("Destinatarii nu au putut fi încărcați. Încearcă din nou."); }
      finally { if (active) setSearching(false); }
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [modal, query, user?.id, direct]);

  function open(next: "add" | "send" | "design") {
    if (inFlight.current) return;
    setAmount(""); setMessage(""); setQuery(""); setRecipient(null); setError(null); setModal(next);
  }
  async function submit() {
    if (inFlight.current || (modal !== "add" && modal !== "send")) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const request = bankRpcRequest({ action: modal, userId: user?.id ?? "",
        level: profile?.hierarchy_level ?? 0, amount: Number(amount), balance,
        targetUserId: recipient?.user_id, username: recipient?.username ?? undefined, note: message });
      const { error: rpcError } = await supabase.rpc(request.name, request.args);
      if (rpcError) throw new Error(rpcError.message);
      toast.success(modal === "send" ? "Transferul HC a fost efectuat." : "HC au fost adăugați în contul selectat.");
      setModal(null);
      try { await onSuccess(); }
      catch (refreshError) { toast.error(`Operațiunea a reușit, dar actualizarea soldului / istoricului a eșuat: ${describeError(refreshError)}. Reîncarcă pagina; nu repeta operațiunea.`); }
    } catch (failure) {
      const text = describeError(failure);
      setError(text);
      toast.error(text);
    } finally { inFlight.current = false; setSubmitting(false); }
  }

  return <>
    <div className="mt-7 flex flex-wrap justify-center gap-4 sm:gap-8" aria-label="Acțiuni bancare">
      {([{ id: "add", label: "Adaugă", icon: Plus }, { id: "send", label: "Trimite", icon: Send }, { id: "design", label: "Design card", icon: Palette }] as const).map(({ id, label, icon: Icon }) =>
        <button key={id} type="button" onClick={() => open(id)} className="bank-action group flex min-w-24 flex-col items-center gap-2 rounded-xl border border-border px-4 py-3 font-sans text-sm transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-primary">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-border"><Icon className="h-5 w-5" aria-hidden="true" /></span>{label}
        </button>)}
    </div>
    <Dialog open={modal !== null} onOpenChange={(value) => { if (!value && !inFlight.current) setModal(null); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:max-w-xl">
        <DialogHeader><DialogTitle>{modal === "design" ? "Personalizează Designul Cardului" : modal === "send" ? "Trimite Horizons Coin" : "Adaugă Horizons Coin"}</DialogTitle>
          <DialogDescription>{modal === "design" ? "Paleta oficială IUH.Horizons — Brand Manual v1.0" : modal === "send" ? "Transferă HC către un student, folosind username-ul său." : "Adaugă HC în contul tău sau al unui student."}</DialogDescription></DialogHeader>
        {modal === "design" ? <>
          <div className="flex justify-center"><BankCreditCard theme={theme} balance={profile?.credits ?? 0} name={profile?.full_name ?? profile?.email ?? "Student"} agencyCode={profile?.agency_code ?? "—"} /></div>
          <div className="grid gap-3">
            <Label htmlFor="card-sector">Temă de sector</Label>
            <select id="card-sector" className="bank-select" value={chosen.sector.id} onChange={(e) => setTheme(`${e.target.value}::${chosen.glow ? "glow" : ""}`)}>
              {CARD_SECTORS.map((sector) => <option key={sector.id} value={sector.id}>{sector.title}</option>)}
            </select>
            <Label htmlFor="card-agency">Preset de agenție</Label>
            <select id="card-agency" className="bank-select" value={chosen.agencyCode ?? ""} onChange={(e) => {
              const preset = e.target.value;
              const sector = CARD_SECTORS.find((s) => s.agencies.some(([code]) => code === preset)) ?? chosen.sector;
              setTheme(`${sector.id}:${preset}:${chosen.glow ? "glow" : ""}`);
            }}>
              <option value="">Agenția mea — {profile?.agency_code ?? "—"}</option>
              {CARD_SECTORS.filter((s) => s.agencies.length).map((s) => <optgroup key={s.id} label={s.title}>{s.agencies.map(([code, title]) => <option key={code} value={code}>{code} — {title}</option>)}</optgroup>)}
            </select>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={chosen.glow} onChange={(e) => setTheme(`${chosen.sector.id}:${chosen.agencyCode ?? ""}:${e.target.checked ? "glow" : ""}`)} />Strălucire discretă de sector</label>
            <p className="text-xs text-muted-foreground">Presetul schimbă doar aspectul cardului, nu apartenența ta la agenție. Preferința se salvează automat pe acest dispozitiv.</p>
          </div>
          <Button onClick={() => setModal(null)}>Gata</Button>
        </> : modal === "add" && !direct ? <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground">Adăugările manuale de HC necesită autorizarea Rectorului / Prorectorului. Nu poți adăuga HC direct în cont.</p> : <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <fieldset disabled={submitting} className="grid gap-4">
          <div className="grid gap-2">
            {modal === "add" && <Button type="button" variant="outline" onClick={() => { setQuery(""); setRecipient(null); setError(null); }}>Contul meu{!recipient ? " — selectat" : ""}</Button>}
            <Label htmlFor="bank-recipient">{modal === "add" ? "Caută alt cont după username" : "Caută după username"}</Label>
            <Input id="bank-recipient" placeholder="Username, nume sau email" value={query} onChange={(e) => { setQuery(e.target.value); setRecipient(null); }} autoComplete="off" />
            <div aria-live="polite" className="grid max-h-44 gap-2 overflow-y-auto">
              {searching ? <p className="text-sm text-muted-foreground">Se caută destinatari…</p> : recipients.map((r) => <button type="button" key={r.user_id} disabled={modal === "send" && !r.username?.trim()} aria-pressed={recipient?.user_id === r.user_id} onClick={() => { setRecipient(r); setError(null); }} className={`flex items-center gap-3 rounded-lg border p-3 text-left ${recipient?.user_id === r.user_id ? "border-primary bg-muted" : "border-border"}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-primary">{(r.full_name ?? r.username ?? "Student").split(/\s+/).slice(0, 2).map((s) => s[0]).join("").toUpperCase()}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{r.username ? `@${r.username}` : r.full_name ?? "Student"}</span><span className="text-xs text-primary">{r.agencyCode}</span>
              </button>)}
              {!searching && query.trim().length >= 2 && !recipients.length && !error && <p className="text-sm text-muted-foreground">Niciun student găsit.</p>}
            </div>
            {recipient && <p className="text-sm text-primary">Destinatar: {recipient.username ? `@${recipient.username}` : recipient.full_name}</p>}
            {modal === "add" && !recipient && <p className="text-sm text-primary">Destinatar: contul meu</p>}
          </div>
          <div className="grid gap-2"><Label htmlFor="bank-amount">Sumă (HC)</Label><Input id="bank-amount" type="number" min="0.01" step="any" required value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} /></div>
          {modal === "add" && <div className="flex flex-wrap gap-2">{[50, 100, 250, 500].map((n) => <Button type="button" variant="outline" size="sm" key={n} onClick={() => setAmount(String(n))}>+{n} HC</Button>)}</div>}
          <p className="text-sm text-muted-foreground">Sold: {balance} HC</p>
          <div className="grid gap-2"><Label htmlFor="bank-message">{modal === "send" ? "Mesaj / Motiv (opțional)" : "Descriere (opțional)"}</Label><Input id="bank-message" maxLength={250} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
          {error && <p role="alert" className="text-sm text-primary">{error}</p>}
          <Button type="submit" disabled={submitting || (modal === "send" && !recipient?.username?.trim()) || (modal === "add" && query.trim().length > 0 && !recipient)}>{submitting ? "Se procesează…" : modal === "send" ? "Trimite HC" : "Adaugă HC"}</Button>
          </fieldset>
        </form>}
      </DialogContent>
    </Dialog>
  </>;
}
