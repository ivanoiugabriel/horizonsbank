import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Heart, Trophy } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/lib/toast";
import { contestOptions, croniciKeys, feedOptions, myStoriesOptions, safeMediaUrl, setContestOptIn, type Cronica } from "@/lib/cronici";
import { CronicaLightbox } from "@/components/cronici/CronicaLightbox";

export const Route = createFileRoute("/cronici")({
  head: () => ({
    meta: [
      { title: "Cronici | Horizons Arena" },
      { name: "description", content: "Poveștile creatorilor Horizons: citește, apreciază, comentează și votează în concursul lunar Cronici." },
      { property: "og:title", content: "Cronici — Horizons Arena" },
      { property: "og:description", content: "Concursul lunar de povești al comunității Horizons." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CroniciPage,
});

type Tab = "feed" | "concurs" | "mele";
const STATUS: Record<string, string> = { approved: "Aprobată", pending: "În așteptare", rejected: "Respinsă" };

function CroniciPage() {
  const { session } = useAuth();
  const [tab, setTab] = useState<Tab>("feed");
  const [open, setOpen] = useState<Cronica | null>(null);
  const tabs: [Tab, string][] = [["feed", "TOATE CRONICILE"], ["concurs", "CONCURS LUNAR"], ...(session ? [["mele", "POVEȘTILE MELE"] as [Tab, string]] : [])];

  return (
    <main>
      <section className="min-h-screen px-4 py-12">
        <div className="mx-auto max-w-6xl">
          <h1 className="mb-8 text-4xl text-gold">Cronici</h1>
          <div className="mb-6 flex w-full flex-row gap-6 overflow-x-auto border-b border-white/10">
            {tabs.map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`-mb-[1px] whitespace-nowrap bg-transparent pb-4 text-sm font-semibold uppercase tracking-widest transition-colors ${tab === k ? "border-b-2 border-[#C6A357] text-[#C6A357]" : "border-b-2 border-transparent text-white/50 hover:text-white/80"}`}>{l}</button>
            ))}
          </div>
          {tab === "feed" && <Feed onOpen={setOpen} />}
          {tab === "concurs" && <Contest onOpen={setOpen} />}
          {tab === "mele" && session && <Mine uid={session.user.id} onOpen={setOpen} />}
        </div>
      </section>
      {open && <CronicaLightbox story={open} onClose={() => setOpen(null)} />}
    </main>
  );
}

function Card({ s, onOpen, rank }: { s: Cronica; onOpen: (s: Cronica) => void; rank?: number }) {
  const img = safeMediaUrl(s.image_url);
  return (
    <button onClick={() => onOpen(s)} className="group overflow-hidden rounded-xl border border-white/10 bg-white/5 text-left transition hover:border-gold/60">
      <div className="relative aspect-[4/3] bg-black/40">
        {img ? <img src={img} alt={s.title} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center p-4 font-serif text-lg text-gold/70">{s.title}</div>}
        {rank && <span className="absolute left-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-bold text-midnight-deep">#{rank}</span>}
      </div>
      <div className="p-4">
        <p className="truncate font-serif text-ivory group-hover:text-gold">{s.title}</p>
        <p className="text-xs text-white/50">{s.author_name || "Creator Horizons"}</p>
        <div className="mt-2 flex gap-4 text-xs text-white/60">
          <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{s.likes_count}</span>
          <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{s.views_count}</span>
          {s.is_in_contest && <span className="flex items-center gap-1 text-gold"><Trophy className="h-3 w-3" />{s.votes}</span>}
        </div>
      </div>
    </button>
  );
}

function Grid({ q, onOpen, ranked, empty }: { q: { data?: Cronica[]; isLoading: boolean; error: unknown }; onOpen: (s: Cronica) => void; ranked?: boolean; empty: string }) {
  if (q.isLoading) return <p className="text-white/50">Se încarcă…</p>;
  if (q.error) return <p className="text-red-400">Nu am putut încărca cronicile.</p>;
  if (!q.data?.length) return <p className="text-white/50">{empty}</p>;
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
  if (q.isLoading) return <p className="text-white/50">Se încarcă…</p>;
  if (!q.data?.length) return <p className="text-white/50">Nu ai trimis încă nicio poveste.</p>;
  return (
    <div className="space-y-3">
      {q.data.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
          <button onClick={() => onOpen(s)} className="min-w-0 flex-1 text-left">
            <p className="truncate font-serif text-ivory hover:text-gold">{s.title}</p>
            <p className="text-xs text-white/50">{new Date(s.created_at).toLocaleDateString("ro-RO")} • {s.views_count} vizualizări • {s.votes} voturi</p>
          </button>
          <span className={`rounded-full border px-3 py-1 text-xs uppercase tracking-wider ${s.status === "approved" ? "border-green-800 text-green-400" : s.status === "rejected" ? "border-red-900 text-red-400" : "border-yellow-700 text-yellow-400"}`}>{STATUS[s.status] ?? s.status}</span>
          {s.status === "approved" && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ivory">
              <input type="checkbox" className="h-4 w-4 accent-[#C6A357]" checked={s.is_in_contest} disabled={toggle.isPending} onChange={(e) => toggle.mutate({ s, v: e.target.checked })} />
              Participă la concursul lunar
            </label>
          )}
        </div>
      ))}
    </div>
  );
}
