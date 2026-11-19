import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { X, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { grantArenaCredits } from "@/lib/credits";

type Question = {
  id: string;
  question_text: string;
  is_multiple: boolean;
  options: string[];
  correct_options: string[];
  position: number;
};

type Props = {
  quizId: string;
  quizTitle: string;
  totalPoints: number;
  userId: string;
  onClose: () => void;
  onCompleted: () => void;
};

const arraysEqual = (a: string[], b: string[]) => {
  if (a.length !== b.length) return false;
  const as = [...a].sort();
  const bs = [...b].sort();
  return as.every((v, i) => v === bs[i]);
};

export function QuizModal({ quizId, quizTitle, totalPoints, userId, onClose, onCompleted }: Props) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("arena_questions")
        .select("id, question_text, is_multiple, options, correct_options, position")
        .eq("quiz_id", quizId)
        .order("position", { ascending: true });
      if (error) {
        toast.error(`Eroare întrebări: ${error.message}`);
        setLoading(false);
        return;
      }
      setQuestions((data as Question[]) ?? []);
      setLoading(false);
    })();
  }, [quizId]);

  const toggle = (q: Question, opt: string) => {
    setAnswers((prev) => {
      const cur = prev[q.id] ?? [];
      if (q.is_multiple) {
        return {
          ...prev,
          [q.id]: cur.includes(opt) ? cur.filter((c) => c !== opt) : [...cur, opt],
        };
      }
      return { ...prev, [q.id]: [opt] };
    });
  };

  const submit = async () => {
    if (!userId || questions.length === 0) return;
    setSubmitting(true);
    const perQ = totalPoints / questions.length;
    let earned = 0;
    for (const q of questions) {
      const userAns = answers[q.id] ?? [];
      if (arraysEqual(userAns, q.correct_options)) earned += perQ;
    }
    earned = Math.round(earned);

    const { error: attemptErr } = await supabase.from("arena_quiz_attempts").insert({
      user_id: userId,
      quiz_id: quizId,
      earned_points: earned,
    });
    if (attemptErr) {
      setSubmitting(false);
      toast.error(`Salvare încercare eșuată: ${attemptErr.message}`);
      return;
    }

    if (earned > 0) {
      const { error: creditErr } = await grantArenaCredits(
        userId,
        earned,
        `Recompensă test: ${quizTitle}`,
      );
      if (creditErr) {
        setSubmitting(false);
        toast.error(`Recompensă eșuată: ${creditErr}`);
        return;
      }
    }

    setSubmitting(false);
    toast.success(`Test finalizat! Ai câștigat ${earned} credite.`);
    onCompleted();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="relative max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-lg border border-gold/40 bg-midnight p-8 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/60 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="font-serif text-[10px] uppercase tracking-[0.4em] text-gold">Test Arena</p>
        <h2 className="font-serif text-3xl text-white mt-1">{quizTitle}</h2>
        <p className="mt-1 text-sm text-white/55">Total: {totalPoints} puncte</p>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="mt-6 space-y-5">
            {questions.map((q, i) => (
              <div key={q.id} className="rounded-md border border-white/10 bg-midnight-deep/60 p-5">
                <p className="font-serif text-white">
                  <span className="text-gold mr-2">{i + 1}.</span>
                  {q.question_text}
                </p>
                <div className="mt-3 space-y-2">
                  {q.options.map((opt) => {
                    const selected = (answers[q.id] ?? []).includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-3 rounded-md border px-3 py-2 cursor-pointer text-sm transition-colors ${
                          selected
                            ? "border-gold bg-gold/10 text-gold"
                            : "border-white/10 bg-midnight text-white/85 hover:border-white/30"
                        }`}
                      >
                        <input
                          type={q.is_multiple ? "checkbox" : "radio"}
                          name={`q-${q.id}`}
                          checked={selected}
                          onChange={() => toggle(q, opt)}
                          className="accent-gold"
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              onClick={submit}
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-gold px-6 py-3 font-serif text-sm uppercase tracking-[0.2em] text-midnight-deep hover:bg-gold-light disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" /> {submitting ? "Se trimite..." : "Trimite"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
