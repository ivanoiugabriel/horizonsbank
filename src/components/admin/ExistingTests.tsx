import { useEffect, useState, useCallback } from "react";
import { toast } from "@/lib/toast";
import { Trash2, BookOpen, Clock, Award, Calendar, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Quiz = {
  id: string;
  title: string;
  total_points: number;
  expires_at: string;
  created_at: string;
};

export function ExistingTests() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("arena_quizzes")
      .select("id, title, total_points, expires_at, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error(`Eroare încărcare teste: ${error.message}`);
      setLoading(false);
      return;
    }
    setQuizzes((data as Quiz[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Sigur dorești să ștergi testul "${title}"? Această acțiune este ireversibilă.`)) {
      return;
    }
    setDeletingId(id);

    // Delete questions first to avoid FK issues if there is no ON DELETE CASCADE
    const { error: qErr } = await supabase.from("arena_questions").delete().eq("quiz_id", id);
    if (qErr) {
      toast.error(`Eroare ștergere întrebări: ${qErr.message}`);
      setDeletingId(null);
      return;
    }

    const { error } = await supabase.from("arena_quizzes").delete().eq("id", id);
    setDeletingId(null);
    if (error) {
      toast.error(`Eroare ștergere test: ${error.message}`);
      return;
    }
    toast.success("Test șters cu succes.");
    fetchQuizzes();
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("ro-RO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isExpired = (iso: string) => new Date(iso).getTime() < Date.now();

  return (
    <section className="rounded-lg border border-white/10 bg-midnight/60 p-6">
      <div className="flex items-center gap-3 mb-4">
        <BookOpen className="h-5 w-5 text-gold" />
        <h3 className="font-serif text-xl text-white">Teste Existente</h3>
        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-white/10 px-2 py-0.5 font-sans text-xs font-semibold text-white/85">
          {quizzes.length}
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center px-6 py-14 text-sm text-white/45">
          Se încarcă testele…
        </div>
      ) : quizzes.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-sm text-white/45 gap-2">
          <AlertTriangle className="h-5 w-5 text-white/30" />
          Nicio test în sistem.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10">
                <th className="py-3 px-3 font-serif text-xs uppercase tracking-[0.2em] text-gold/80">Titlu</th>
                <th className="py-3 px-3 font-serif text-xs uppercase tracking-[0.2em] text-gold/80 w-28">Puncte</th>
                <th className="py-3 px-3 font-serif text-xs uppercase tracking-[0.2em] text-gold/80 w-40">Expiră</th>
                <th className="py-3 px-3 font-serif text-xs uppercase tracking-[0.2em] text-gold/80 w-40">Creat</th>
                <th className="py-3 px-3 w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {quizzes.map((q) => {
                const expired = isExpired(q.expires_at);
                return (
                  <tr key={q.id} className="group hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-sm text-white">{q.title}</span>
                        {expired && (
                          <span className="inline-flex items-center rounded-sm bg-[#e57373]/10 border border-[#e57373]/30 px-1.5 py-0.5 font-sans text-[10px] uppercase tracking-wider text-[#e57373]">
                            Expirat
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1.5 font-sans text-xs text-gold">
                        <Award className="h-3.5 w-3.5" /> {q.total_points}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1.5 font-sans text-xs text-white/60">
                        <Clock className="h-3.5 w-3.5" /> {formatDate(q.expires_at)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1.5 font-sans text-xs text-white/60">
                        <Calendar className="h-3.5 w-3.5" /> {formatDate(q.created_at)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        onClick={() => handleDelete(q.id, q.title)}
                        disabled={deletingId === q.id}
                        className="rounded-sm border border-[#e57373]/40 bg-[#e57373]/10 p-2 text-[#e57373] hover:bg-[#e57373]/20 disabled:opacity-50 transition-colors"
                        title="Șterge testul"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
