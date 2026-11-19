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
      if (!uid) throw new Error("Autentifică-te pentru a vota.");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="relative grid max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-xl border border-white/10 bg-midnight-deep md:grid-cols-[1.4fr_1fr]" onClick={(e) => e.stopPropagation()}>
        <button aria-label="Închide" onClick={onClose} className="absolute right-3 top-3 z-10 rounded-full bg-black/50 p-2 text-ivory hover:text-gold"><X className="h-5 w-5" /></button>
        <div className="flex min-h-[260px] items-center justify-center bg-black">
          {img ? <img src={img} alt={story.title} className="max-h-[90vh] w-full object-contain" /> : <p className="p-8 font-serif text-2xl text-gold">{story.title}</p>}
        </div>
        <div className="flex max-h-[90vh] flex-col">
          <div className="border-b border-white/10 p-5">
            <p className="text-xs uppercase tracking-widest text-gold">{story.author_name || "Creator Horizons"}{story.social_username ? ` • @${story.social_username}` : ""}</p>
            <h2 className="mt-1 text-xl text-ivory">{story.title}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-white/70">{story.content}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <button onClick={() => like.mutate()} disabled={like.isPending} className={`flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 ${social.data?.liked ? "text-gold" : "text-white/70"} hover:text-gold`}>
                <Heart className={`h-4 w-4 ${social.data?.liked ? "fill-current" : ""}`} /> {social.data?.likes ?? story.likes_count}
              </button>
              <span className="flex items-center gap-1 px-2 text-white/50"><Eye className="h-4 w-4" /> {views}</span>
              <button onClick={share} className="rounded-md border border-white/10 p-1.5 text-white/70 hover:text-gold" aria-label="Distribuie"><Share2 className="h-4 w-4" /></button>
              <button onClick={report} className="rounded-md border border-white/10 p-1.5 text-white/70 hover:text-gold" aria-label="Raportează"><Flag className="h-4 w-4" /></button>
            </div>
            {isContestEligible(story) && (
              <button onClick={() => vote.mutate()} disabled={vote.isPending} className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-gold py-2.5 text-sm font-semibold uppercase tracking-widest text-midnight-deep hover:bg-gold-light disabled:opacity-60">
                <Trophy className="h-4 w-4" /> Votează • {votes}
              </button>
            )}
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {social.isLoading && <p className="text-sm text-white/50">Se încarcă comentariile…</p>}
            {social.data?.comments.length === 0 && <p className="text-sm text-white/50">Fii primul care comentează.</p>}
            {social.data?.comments.map((c) => (
              <div key={c.id} className="rounded-md border border-white/10 bg-white/5 p-3">
                <p className="text-xs font-semibold text-gold">{c.author ?? "Membru Horizons"}</p>
                <p className="mt-1 text-sm text-ivory">{c.content}</p>
              </div>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (v) comment.mutate(v); }} className="flex gap-2 border-t border-white/10 p-3">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={uid ? "Scrie un comentariu..." : "Autentifică-te pentru a comenta"} disabled={!uid}
              className="flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-ivory placeholder:text-white/40 focus:border-gold focus:outline-none" />
            <button type="submit" disabled={!uid || comment.isPending} className="rounded-md bg-gold px-3 text-midnight-deep disabled:opacity-50" aria-label="Trimite"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      </div>
    </div>
  );
}
