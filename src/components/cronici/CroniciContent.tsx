import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Heart, Trophy } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/lib/toast";
import { contestOptions, croniciKeys, feedOptions, myStoriesOptions, safeMediaUrl, setContestOptIn, type Cronica } from "@/lib/cronici";
import { CronicaLightbox } from "@/components/cronici/CronicaLightbox";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";
import { BookOpen } from "lucide-react";

type Tab = "feed" | "concurs" | "mele";
const STATUS: Record<string, string> = { approved: "Aprobată", pending: "În așteptare", rejected: "Respinsă" };

export function CroniciContent() {
  const { user, session } = useAuth();
  const [tab, setTab] = useState<Tab>("feed");
  const [open, setOpen] = useState<Cronica | null>(null);
  const tabs: [Tab, string][] = [["feed", "TOATE CRONICILE"], ["concurs", "CONCURS LUNAR"], ...(session ? [["mele", "POVEȘTILE MELE"] as [Tab, string]] : [])];

  return (
    <>
      <div className="dark-surface mb-6 flex w-full flex-row gap-6 overflow-x-auto border-b border-border bg-surface-bar px-4">
        {tabs.map(([k, l]) => (
          <Button variant="ghost" key={k} onClick={() => setTab(k)} className={`-mb-[1px] whitespace-nowrap bg-transparent pb-4 text-sm font-semibold uppercase tracking-widest transition-colors ${tab === k ? "border-b-2 border-primary text-primary" : "border-b-2 border-transparent text-muted-foreground hover:text-muted-foreground"}`}>{l}</Button>
        ))}
      </div>
      {tab === "feed" && <Feed onOpen={setOpen} />}
      {tab === "concurs" && <Contest onOpen={setOpen} />}
      {tab === "mele" && user && <Mine uid={user.id} onOpen={setOpen} />}
      {open && <CronicaLightbox story={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Card({ s, onOpen, rank }: { s: Cronica; onOpen: (s: Cronica) => void; rank?: number }) {
  const img = safeMediaUrl(s.image_url);
  return (
    <Button variant="ghost" onClick={() => onOpen(s)} className="group overflow-hidden rounded-xl border border-border bg-card text-left transition hover:border-border">
      <div className="relative aspect-[4/3] bg-overlay/40">
        {img ? <img src={img} alt={s.title} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center p-4 font-sans text-lg text-primary">{s.title}</div>}
        {rank && <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">#{rank}</span>}
      </div>
      <div className="p-4">
        <p className="truncate font-serif text-foreground group-hover:text-primary">{s.title}</p>
        <p className="text-xs text-muted-foreground">{s.author_name || "Creator Horizons"}</p>
        <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{s.likes_count}</span>
          <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{s.views_count}</span>
          {s.is_in_contest && <span className="flex items-center gap-1 text-primary"><Trophy className="h-3 w-3" />{s.votes}</span>}
        </div>
      </div>
    </Button>
  );
}

function Grid({ q, onOpen, ranked, empty }: { q: { data?: Cronica[]; isLoading: boolean; error: unknown }; onOpen: (s: Cronica) => void; ranked?: boolean; empty: string }) {
  if (q.isLoading) return <LoadingSpinner />;
  if (q.error) return <p className="text-destructive">Nu am putut încărca cronicile.</p>;
  if (!q.data?.length) return <p className="text-muted-foreground">{empty}</p>;
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{q.data.map((s, i) => <Card key={s.id} s={s} onOpen={onOpen} rank={ranked ? i + 1 : undefined} />)}</div>;
}

function Feed({ onOpen }: { onOpen: (s: Cronica) => void }) {
  return <Grid q={useQuery(feedOptions)} onOpen={onOpen} empty="Nu există încă cronici aprobate." />;
}

function Contest({ onOpen }: { onOpen: (s: Cronica) => void }) {
  return <Grid q={useQuery(contestOptions)} onOpen={onOpen} ranked empty="Nicio poveste înscrisă în concursul acestei luni." />;
}

function Mine({ uid, onOpen }: { uid: string; onOpen: (s: Cronica) => void }) {
  const qc = useQueryClient();
  const q = useQuery(myStoriesOptions(uid));
  const toggle = useMutation({
    mutationFn: ({ s, v }: { s: Cronica; v: boolean }) => setContestOptIn(s, uid, v),
    onSuccess: (_d, { v }) => { toast.success(v ? "Povestea participă la concurs!" : "Povestea a fost retrasă din concurs."); qc.invalidateQueries({ queryKey: croniciKeys.all }); },
    onError: (e) => toast.error(e),
  });
  if (q.isLoading) return <LoadingSpinner />;
  if (!q.data?.length) return <EmptyState icon={BookOpen} title="Nicio poveste" description="Nu ai trimis nicio poveste încă. Participă la concurs!" />;
  return (
    <div className="space-y-3">
      {q.data.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4">
          <Button variant="ghost" onClick={() => onOpen(s)} className="min-w-0 flex-1 text-left">
            <p className="truncate font-serif text-foreground hover:text-primary">{s.title}</p>
            <p className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleDateString("ro-RO")} • {s.views_count} vizualizări • {s.votes} voturi</p>
          </Button>
          <span className={`rounded-full border px-3 py-1 text-xs uppercase tracking-wider ${s.status === "approved" ? "border-border text-primary" : s.status === "rejected" ? "border-border text-destructive" : "border-border text-primary"}`}>{STATUS[s.status] ?? s.status}</span>
          {s.status === "approved" && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <input type="checkbox" className="h-4 w-4 accent-primary" checked={s.is_in_contest} disabled={toggle.isPending} onChange={(e) => toggle.mutate({ s, v: e.target.checked })} />
              Participă la concursul lunar
            </label>
          )}
        </div>
      ))}
    </div>
  );
}
