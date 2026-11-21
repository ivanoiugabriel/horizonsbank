import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FileUp, Loader2, Send, Ticket as TicketIcon, UserRoundSearch, X } from "lucide-react";
import { TicketManager } from "@/components/admin/TicketManager";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { TICKET_STATUS_CLASS, TICKET_STATUS_LABEL, type TicketRow, type TicketStatus } from "@/lib/tickets";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";
import { ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/tickets")({
  component: TicketsPage,
  head: () => ({
    meta: [
      { title: "Tichete — Horizons Arena" },
      { name: "description", content: "Raportează probleme și urmărește tichetele în Horizons Arena." },
      { property: "og:title", content: "Tichete — Horizons Arena" },
      { property: "og:description", content: "Raportează probleme și urmărește tichetele în Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

export type { TicketStatus } from "@/lib/tickets";

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`inline-flex rounded-sm border px-2.5 py-1 font-sans text-[10px] uppercase tracking-[0.2em] ${TICKET_STATUS_CLASS[status]}`}>
      {TICKET_STATUS_LABEL[status]}
    </span>
  );
}

const STAFF_ROLES = ["rector", "decan", "prodecan", "secretar"];
const BUG_CATEGORIES = ["Magazin", "Ruletă", "Autentificare", "Altele"];
const REPORT_REASONS = ["Limbaj abuziv", "Trișare / Exploit", "Spam", "Comportament toxic", "Altele"];
const inputClass = "w-full rounded-sm border border-border bg-card p-3 text-sm text-foreground outline-none transition-colors placeholder:text-text-tertiary focus:border-primary";

type ProfileHit = { user_id: string; username: string | null; horizon_id: number | null };
type PageTab = "report" | "management";
type ReportTab = "bug" | "student";

function TicketsPage() {
  const { user, session, profile, loading: authLoading } = useAuth();
  const [pageTab, setPageTab] = useState<PageTab>("report");
  const [reportTab, setReportTab] = useState<ReportTab>("bug");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(BUG_CATEGORIES[0]);
  const [bugDescription, setBugDescription] = useState("");
  const [bugFile, setBugFile] = useState<File | null>(null);
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState<ProfileHit[]>([]);
  const [selected, setSelected] = useState<ProfileHit | null>(null);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [studentDescription, setStudentDescription] = useState("");
  const [studentFile, setStudentFile] = useState<File | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const uid = user?.id;
  const isStaff = STAFF_ROLES.includes(profile?.role?.toLowerCase() ?? "");

  const fetchTickets = useCallback(async () => {
    if (!uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.from("tickets").select("*").eq("creator_id", uid).order("created_at", { ascending: false });
    if (error) {
      console.error("tickets fetch error", error);
      toast.error(`Nu s-au putut încărca tichetele: ${error.message}`);
    }
    setTickets((data as TicketRow[] | null) ?? []);
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    if (!authLoading) void fetchTickets();
  }, [authLoading, fetchTickets]);

  useEffect(() => {
    if (selected || search.trim().length < 2) {
      setHits([]);
      return;
    }
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      const term = search.trim();
      const filter = /^\d+$/.test(term) ? `username.ilike.%${term}%,horizon_id.eq.${term}` : `username.ilike.%${term}%`;
      const { data, error } = await supabase.from("profiles").select("user_id, username, horizon_id").or(filter).limit(8);
      if (error) console.error("profile search error", error);
      else setHits((data as ProfileHit[] | null) ?? []);
    }, 250);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search, selected]);

  const uploadEvidence = async (file: File | null) => {
    if (!file || !user) return null;
    const ext = file.name.split(".").pop() ?? "bin";
    const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("tickets_evidence").upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw new Error(`Încărcarea dovezii a eșuat: ${error.message}`);
    return path;
  };

  const submitTicket = async () => {
    if (!user) return;
    if (reportTab === "bug" && (!title.trim() || !bugDescription.trim())) {
      toast.error("Completează titlul și descrierea.");
      return;
    }
    if (reportTab === "student" && (!selected || !studentDescription.trim())) {
      toast.error("Selectează studentul și completează descrierea.");
      return;
    }
    setSubmitting(true);
    try {
      const evidencePath = await uploadEvidence(reportTab === "bug" ? bugFile : studentFile);
      const payload: Omit<TicketRow, "id" | "created_at"> = reportTab === "bug"
        ? { creator_id: user.id, ticket_type: "bug", status: "nedeschis", reported_user_id: null, category, title: title.trim(), description: bugDescription.trim(), evidence_path: evidencePath }
        : { creator_id: user.id, ticket_type: "player_report", status: "nedeschis", reported_user_id: selected?.user_id ?? null, category: reason, title: `Raportare: ${selected?.username ?? selected?.horizon_id ?? "student"}`, description: studentDescription.trim(), evidence_path: evidencePath };
      const { error } = await supabase.from("tickets").insert(payload);
      if (error) throw new Error(error.message);
      toast.success("Tichetul a fost trimis cu succes.");
      setTitle(""); setBugDescription(""); setBugFile(null); setSearch(""); setSelected(null); setStudentDescription(""); setStudentFile(null);
      await fetchTickets();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Tichetul nu a putut fi trimis.";
      console.error("ticket submit error", error);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) return <LoadingSpinner />;
  if (!session) return <main className="min-h-[70vh] bg-surface-bar px-4 py-24 text-center"><h1 className="font-serif text-4xl text-primary">Tichete</h1><p className="mt-3 text-sm text-muted-foreground">Autentifică-te pentru a trimite și vedea tichetele tale.</p></main>;

  return (
    <main className="min-h-screen">
      <section className="section-navy px-4 py-16 sm:px-6 md:py-20">
        <div className="mx-auto max-w-6xl">
          <header className="mb-8 bg-transparent">
            <p className="font-sans text-[10px] uppercase tracking-[0.35em] text-primary">Centrul de suport Arena</p>
            <h1 className="font-serif mt-2 text-4xl text-foreground sm:text-5xl">Tichete</h1>
          </header>

          <nav className="dark-surface flex flex-wrap gap-3 border-b border-border bg-surface-bar px-4 pb-5 pt-4" aria-label="Secțiuni tichete">
            <GoldTab active={pageTab === "report"} onClick={() => setPageTab("report")}>Raportează</GoldTab>
            {isStaff && <GoldTab active={pageTab === "management"} onClick={() => setPageTab("management")}>Management Tichete</GoldTab>}
          </nav>

          {pageTab === "report" && (
            <div className="pt-8">
              <div className="flex flex-wrap gap-3">
                <GoldTab active={reportTab === "bug"} onClick={() => setReportTab("bug")}>Raportare problemă</GoldTab>
                <GoldTab active={reportTab === "student"} onClick={() => setReportTab("student")}>Raportare student</GoldTab>
              </div>

              <div className="mt-6 rounded-md border border-border bg-card p-5 sm:p-6">
                <div className="mb-6 flex items-start gap-3 border-b border-border pb-5">
                  {reportTab === "bug" ? <TicketIcon className="mt-0.5 h-5 w-5 text-primary" /> : <UserRoundSearch className="mt-0.5 h-5 w-5 text-primary" />}
                  <div>
                    <h2 className="font-serif text-xl text-primary">{reportTab === "bug" ? "Raportare problemă" : "Raportare student"}</h2>
                    <p className="mt-1 text-xs leading-5 text-text-tertiary">Completează toate informațiile necesare pentru ca echipa să poată analiza situația.</p>
                  </div>
                </div>

                <div className="space-y-5">
                  {reportTab === "bug" ? (
                    <>
                      <FormField label="Titlu"><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} className={inputClass} placeholder="Scrie pe scurt problema întâmpinată" /></FormField>
                      <FormField label="Categorie"><select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>{BUG_CATEGORIES.map((item) => <option key={item} className="bg-surface-bar" value={item}>{item}</option>)}</select></FormField>
                      <FormField label="Descriere"><textarea value={bugDescription} onChange={(event) => setBugDescription(event.target.value)} maxLength={2000} rows={6} className={inputClass} placeholder="Descrie ce s-a întâmplat și pașii care au dus la problemă" /></FormField>
                      <FileDropzone file={bugFile} onChange={setBugFile} />
                    </>
                  ) : (
                    <>
                      <FormField label="Student raportat">
                        {selected ? (
                          <div className="flex items-center justify-between border border-border bg-muted p-3">
                            <div><p className="font-sans text-sm text-foreground">{selected.username ?? "Fără username"}</p><p className="mt-1 text-xs text-primary">Horizon ID: {selected.horizon_id ?? "—"}</p></div>
                            <Button variant="ghost" size="icon" onClick={() => { setSelected(null); setSearch(""); }} className="text-muted-foreground hover:bg-card hover:text-primary" aria-label="Schimbă studentul"><X /></Button>
                          </div>
                        ) : (
                          <div className="relative">
                            <input value={search} onChange={(event) => setSearch(event.target.value)} className={inputClass} placeholder="Caută după username sau Horizon ID" />
                            {hits.length > 0 && <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto border border-border bg-surface-bar shadow-2xl">{hits.map((hit) => <li key={hit.user_id}><Button variant="ghost" onClick={() => { setSelected(hit); setHits([]); }} className="h-auto w-full justify-between rounded-none px-4 py-3 text-left text-foreground hover:bg-card hover:text-foreground"><span>{hit.username ?? "Fără username"}</span><span className="text-xs text-primary">#{hit.horizon_id ?? "—"}</span></Button></li>)}</ul>}
                          </div>
                        )}
                      </FormField>
                      <FormField label="Motiv"><select value={reason} onChange={(event) => setReason(event.target.value)} className={inputClass}>{REPORT_REASONS.map((item) => <option key={item} className="bg-surface-bar" value={item}>{item}</option>)}</select></FormField>
                      <FormField label="Descriere"><textarea value={studentDescription} onChange={(event) => setStudentDescription(event.target.value)} maxLength={2000} rows={6} className={inputClass} placeholder="Descrie incidentul cât mai clar" /></FormField>
                      <FileDropzone file={studentFile} onChange={setStudentFile} />
                    </>
                  )}
                  <Button onClick={submitTicket} disabled={submitting} className="mt-4 h-auto w-full rounded-sm bg-primary py-4 font-sans font-bold uppercase tracking-[0.2em] text-primary-foreground shadow-none hover:bg-primary-hover">
                    {submitting ? <Loader2 className="animate-spin" /> : <Send />} Trimite tichetul
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section-cream px-4 py-16 sm:px-6 md:py-20">
        <div className="mx-auto max-w-6xl">
          {pageTab === "report" ? (
            <div>
              <div className="mb-4 flex items-end justify-between border-b border-border pb-4"><div><p className="text-[10px] uppercase tracking-[0.25em] text-primary">Istoric personal</p><h2 className="font-serif mt-1 text-2xl text-foreground">Tichetele mele</h2></div><span className="font-sans text-sm text-text-tertiary">{tickets.length}</span></div>
              <div className="overflow-hidden border border-border">
                {loading ? <LoadingSpinner /> : tickets.length === 0 ? <EmptyState icon={ShieldCheck} title="Dosarul tău este curat." description="Felicitări! Nu ai nicio abatere înregistrată în ecosistem." /> : <ul className="divide-y divide-divider">{tickets.map((ticket) => <li key={ticket.id} className="flex flex-col gap-3 bg-card px-4 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="truncate font-sans text-foreground">{ticket.title || "Tichet"}</p><p className="mt-1 text-xs text-text-tertiary">{ticket.category ?? "Fără categorie"} · {new Date(ticket.created_at).toLocaleString("ro-RO")}</p></div><StatusBadge status={ticket.status} /></li>)}</ul>}
              </div>
            </div>
          ) : <TicketManager embedded />}
        </div>
      </section>
    </main>
  );
}

function GoldTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return <Button onClick={onClick} className={`h-10 rounded-sm border px-5 font-sans text-[11px] uppercase tracking-[0.18em] shadow-none ${active ? "border-primary bg-primary text-primary-foreground hover:bg-primary-hover" : "border-border bg-transparent text-primary hover:border-primary hover:bg-muted"}`}>{children}</Button>;
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">{label}</span>{children}</label>;
}

function FileDropzone({ file, onChange }: { file: File | null; onChange: (file: File | null) => void }) {
  return <FormField label="Dovadă"><label className="flex min-h-28 cursor-pointer flex-col items-center justify-center border border-dashed border-border bg-card p-6 text-center text-muted-foreground transition-colors hover:border-primary hover:bg-card"><FileUp className="mb-2 h-6 w-6 text-primary" /><span className="text-sm">{file ? file.name : "Încarcă un fișier (opțional)"}</span><span className="mt-1 text-[10px] uppercase tracking-widest text-text-tertiary">Imagine sau video</span><input type="file" accept="image/*,video/*" className="sr-only" onChange={(event) => onChange(event.target.files?.[0] ?? null)} /></label></FormField>;
}
