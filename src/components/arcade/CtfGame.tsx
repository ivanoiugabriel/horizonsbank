import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Terminal, Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { EmptyState } from "@/components/EmptyState";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";

type Enigma = {
  id: string;
  title: string | null;
  description: string | null;
  image_url: string | null;
};

export function CtfGame() {
  const { user } = useAuth();
  const [enigma, setEnigma] = useState<Enigma | null>(null);
  const [loading, setLoading] = useState(true);
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("arena_ctf_enigmas")
        .select("id, title, description, image_url")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1);
      if (!active) return;
      if (error) toast.error(`Eroare enigmă: ${error.message}`);
      else setEnigma(((data as Enigma[]) ?? [])[0] ?? null);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !enigma || !value.trim()) return;
    setSubmitting(true);
    const { data, error } = await supabase.rpc("submit_ctf_answer", {
      p_user_id: user.id,
      p_enigma_id: enigma.id,
      p_answer_attempt: value.trim(),
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    const reward =
      typeof data === "number"
        ? data
        : Number((data as { reward?: number; credits?: number } | null)?.reward ??
            (data as { credits?: number } | null)?.credits ??
            0);
    toast.success(
      reward > 0 ? `🎉 Cod corect! Ai primit ${reward} credite.` : "🎉 Cod corect!",
    );
    setValue("");
  };

  return (
    <div className="rounded-lg border border-border bg-overlay/90 p-6 font-sans">
      <div className="flex items-center gap-2 text-primary text-xs uppercase tracking-[0.3em]">
        <Terminal className="h-4 w-4" />
        Enigma Săptămânii
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : !enigma ? (
        <EmptyState icon={Terminal} title="Niciun joc activ" description="Revino mai târziu pentru noi provocări." />
      ) : (
        <>
          <h3 className="font-serif mt-5 text-lg text-primary">&gt; {enigma.title ?? "Enigma"}</h3>
          {enigma.description && (
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-primary">
              {enigma.description}
            </p>
          )}
          {enigma.image_url && (
            <img
              src={enigma.image_url}
              alt={enigma.title ?? "Enigma"}
              className="mt-4 w-full rounded-md border border-border"
            />
          )}

          <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="root@arena:~$ introdu codul..."
              className="flex-1 rounded-md border border-border bg-overlay/70 px-4 py-2.5 text-sm text-primary placeholder:text-primary focus:border-border focus:outline-none"
            />
            <Button variant="ghost"
              type="submit"
              disabled={submitting || !value.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.25em] text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Decriptează
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
