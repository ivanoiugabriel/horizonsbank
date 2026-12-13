import { requireSignIn } from "@/lib/ssoSession";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Flag, Heart, Send, Share2, Trophy, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/lib/toast";
import { croniciKeys, safeMediaUrl, socialOptions, type Cronica } from "@/lib/cronici";
import { isContestEligible } from "@/lib/cronici-rules";

export function CronicaLightbox({ story, onClose }: { story: Cronica; onClose: () => void }) {
  const { user } = useAuth();
  const uid = user?.id;
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [votes, setVotes] = useState(story.votes);
  const [views, setViews] = useState(story.views_count);
  const viewed = useRef(false);
  const social = useQuery(socialOptions(story.id, uid));
  const img = safeMediaUrl(story.image_url);

  useEffect(() => {
    if (viewed.current || !uid) return;
    viewed.current = true;
    supabase.rpc("increment_cronica_views", { p_cronica_id: story.id, p_user_id: uid }).then(({ error }) => {
      if (!error) { setViews((v) => v + 1); qc.invalidateQueries({ queryKey: croniciKeys.all }); }
    });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [story.id, uid]);

  const refreshSocial = () => qc.invalidateQueries({ queryKey: croniciKeys.social(story.id, uid) });

  const like = useMutation({
    mutationFn: async () => {
      if (!uid) throw new Error("Autentifică-te pentru a aprecia.");
      const q = social.data?.liked
        ? supabase.from("arena_cronici_likes").delete().eq("cronica_id", story.id).eq("user_id", uid)
        : supabase.from("arena_cronici_likes").insert({ cronica_id: story.id, user_id: uid });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: refreshSocial,
    onError: (e) => toast.error(e),
  });

  const vote = useMutation({
    mutationFn: async () => {
      if (!requireSignIn(uid)) throw new Error("Autentifică-te pentru a vota.");
      const { error } = await supabase.rpc("increment_cronica_votes", { p_cronica_id: story.id, p_user_id: uid });
      if (error) throw error;
    },
    onSuccess: () => { setVotes((v) => v + 1); toast.success("Vot înregistrat!"); qc.invalidateQueries({ queryKey: croniciKeys.contest }); },
    onError: (e) => toast.error(e),
  });

  const comment = useMutation({
    mutationFn: async (content: string) => {
      if (!uid) throw new Error("Autentifică-te pentru a comenta.");
      const { error } = await supabase.from("arena_cronici_comments").insert({ cronica_id: story.id, user_id: uid, content });
      if (error) throw error;
    },
    onSuccess: () => { setText(""); refreshSocial(); },
    onError: (e) => toast.error(e),
  });

  const report = async () => {
    if (!uid) return toast.error("Autentifică-te pentru a raporta.");
    const { error } = await supabase.from("tickets").insert({
      creator_id: uid, ticket_type: "player", status: "nedeschis", reported_user_id: story.user_id,
      category: "cronica", title: `Raport cronică: ${story.title}`, description: `Cronica ${story.id}`,
    });
    error ? toast.error(error) : toast.success("Raport trimis echipei.");
  };

  const share = async () => {
    const url = `${window.location.origin}/cronici?story=${story.id}`;
    try { await navigator.clipboard.writeText(url); toast.success("Link copiat!"); } catch { toast.error("Nu am putut copia linkul."); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="relative grid max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-lg border border-border bg-card md:grid-cols-[1.4fr_1fr] md:overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <Button variant="ghost" aria-label="Închide" onClick={onClose} className="absolute right-3 top-3 z-10 rounded-full bg-overlay/50 p-2 text-foreground hover:text-primary"><X className="h-5 w-5" /></Button>
        <div className="flex min-h-[260px] items-center justify-center bg-card">
          {img ? <img src={img} alt={story.title} className="max-h-[90vh] w-full object-contain" /> : <p className="p-8 font-serif text-2xl text-foreground">{story.title}</p>}
        </div>
        <div className="flex min-w-0 flex-col md:max-h-[90vh]">
          <div className="border-b border-border p-5 pr-12">
            <p className="text-xs uppercase tracking-widest text-primary">{story.author_name || "Creator Horizons"}{story.social_username ? ` • @${story.social_username}` : ""}</p>
            <h2 className="font-serif mt-1 text-xl text-foreground">{story.title}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{story.content}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <Button variant="ghost" onClick={() => like.mutate()} disabled={like.isPending} className={`flex items-center gap-1 rounded-md border border-border px-3 py-1.5 ${social.data?.liked ? "text-primary" : "text-muted-foreground"} hover:text-primary`}>
                <Heart className={`h-4 w-4 ${social.data?.liked ? "fill-current" : ""}`} /> {social.data?.likes ?? story.likes_count}
              </Button>
              <span className="flex items-center gap-1 px-2 text-muted-foreground"><Eye className="h-4 w-4" /> {views}</span>
              <Button variant="ghost" onClick={share} className="rounded-md border border-border p-1.5 text-muted-foreground hover:text-primary" aria-label="Distribuie"><Share2 className="h-4 w-4" /></Button>
              <Button variant="ghost" onClick={report} className="rounded-md border border-border p-1.5 text-muted-foreground hover:text-primary" aria-label="Raportează"><Flag className="h-4 w-4" /></Button>
            </div>
            {isContestEligible(story) && (
              <Button variant="ghost" onClick={() => vote.mutate()} disabled={vote.isPending} className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-semibold uppercase tracking-widest text-primary-foreground hover:bg-primary-hover disabled:opacity-60">
                <Trophy className="h-4 w-4" /> Votează • {votes}
              </Button>
            )}
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {social.isLoading && <p className="text-sm text-muted-foreground">Se încarcă comentariile…</p>}
            {social.data?.comments.length === 0 && <p className="text-sm text-muted-foreground">Fii primul care comentează.</p>}
            {social.data?.comments.map((c) => (
              <div key={c.id} className="rounded-md border border-border bg-card p-3">
                <p className="text-xs font-semibold text-primary">{c.author ?? "Membru Horizons"}</p>
                <p className="mt-1 text-sm text-foreground">{c.content}</p>
              </div>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (v) comment.mutate(v); }} className="flex gap-2 border-t border-border p-3">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={uid ? "Scrie un comentariu..." : "Autentifică-te pentru a comenta"} disabled={!uid}
              className="min-w-0 flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none" />
            <Button variant="ghost" type="submit" disabled={!uid || comment.isPending} className="rounded-md bg-primary px-3 text-primary-foreground disabled:opacity-50" aria-label="Trimite"><Send className="h-4 w-4" /></Button>
          </form>
        </div>
      </div>
    </div>
  );
}
