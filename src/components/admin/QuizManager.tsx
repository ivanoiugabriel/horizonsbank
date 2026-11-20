import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "@/lib/toast";
import { Plus, Trash2, BookOpen, Save } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";

type Question = {
  question_text: string;
  is_multiple: boolean;
  options: string[];
  correct_options: string[];
};

const blankQuestion = (): Question => ({
  question_text: "",
  is_multiple: false,
  options: ["", ""],
  correct_options: [],
});

export function QuizManager() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [totalPoints, setTotalPoints] = useState<number>(10);
  const [expiresAt, setExpiresAt] = useState("");
  const [questions, setQuestions] = useState<Question[]>([blankQuestion()]);
  const [saving, setSaving] = useState(false);

  const addQuestion = () => {
    if (questions.length >= 10) {
      toast.error("Maxim 10 întrebări.");
      return;
    }
    setQuestions((q) => [...q, blankQuestion()]);
  };

  const updateQuestion = (idx: number, patch: Partial<Question>) =>
    setQuestions((qs) => qs.map((q, i) => (i === idx ? { ...q, ...patch } : q)));

  const removeQuestion = (idx: number) =>
    setQuestions((qs) => qs.filter((_, i) => i !== idx));

  const updateOption = (qIdx: number, oIdx: number, value: string) => {
    setQuestions((qs) =>
      qs.map((q, i) => {
        if (i !== qIdx) return q;
        const oldVal = q.options[oIdx];
        const newOptions = q.options.map((o, j) => (j === oIdx ? value : o));
        const newCorrect = q.correct_options.map((c) => (c === oldVal ? value : c));
        return { ...q, options: newOptions, correct_options: newCorrect };
      }),
    );
  };

  const addOption = (qIdx: number) =>
    setQuestions((qs) =>
      qs.map((q, i) => (i === qIdx ? { ...q, options: [...q.options, ""] } : q)),
    );

  const removeOption = (qIdx: number, oIdx: number) =>
    setQuestions((qs) =>
      qs.map((q, i) => {
        if (i !== qIdx) return q;
        const removed = q.options[oIdx];
        return {
          ...q,
          options: q.options.filter((_, j) => j !== oIdx),
          correct_options: q.correct_options.filter((c) => c !== removed),
        };
      }),
    );

  const toggleCorrect = (qIdx: number, opt: string) => {
    setQuestions((qs) =>
      qs.map((q, i) => {
        if (i !== qIdx) return q;
        if (q.is_multiple) {
          const exists = q.correct_options.includes(opt);
          return {
            ...q,
            correct_options: exists
              ? q.correct_options.filter((c) => c !== opt)
              : [...q.correct_options, opt],
          };
        }
        return { ...q, correct_options: [opt] };
      }),
    );
  };

  const reset = () => {
    setTitle("");
    setTotalPoints(10);
    setExpiresAt("");
    setQuestions([blankQuestion()]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !expiresAt || totalPoints < 1) {
      toast.error("Completează titlul, punctele și data expirării.");
      return;
    }
    for (const q of questions) {
      if (!q.question_text.trim()) return toast.error("Toate întrebările au nevoie de text.");
      const opts = q.options.map((o) => o.trim()).filter(Boolean);
      if (opts.length < 2) return toast.error("Fiecare întrebare are nevoie de min. 2 opțiuni.");
      if (q.correct_options.length === 0)
        return toast.error("Selectează cel puțin un răspuns corect / întrebare.");
    }

    if (!user) return;
    setSaving(true);
    const uid = user.id;

    const payload = {
      title: title.trim(),
      total_points: totalPoints,
      expires_at: new Date(expiresAt).toISOString(),
      ...(uid ? { created_by: uid } : {}),
    };

    let quizId: string | null = null;
    const { data: quiz, error: qErr } = await supabase
      .from("arena_quizzes")
      .insert(payload)
      .select("id")
      .single();

    if (qErr || !quiz) {
      // Fallback: insert without RETURNING, then look the row up.
      const { error: insErr } = await supabase.from("arena_quizzes").insert(payload);
      if (insErr) {
        setSaving(false);
        toast.error(`Creare test eșuată: ${insErr.message}`);
        return;
      }
      const { data: found } = await supabase
        .from("arena_quizzes")
        .select("id")
        .eq("title", payload.title)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      quizId = (found as { id: string } | null)?.id ?? null;
      if (!quizId) {
        setSaving(false);
        toast.error(`Creare test eșuată: ${qErr?.message ?? "unknown"}`);
        return;
      }
    } else {
      quizId = quiz.id;
    }

    const rows = questions.map((q, i) => ({
      quiz_id: quizId,
      question_text: q.question_text.trim(),
      is_multiple_choice: q.is_multiple,
      options: q.options.map((o) => o.trim()).filter(Boolean),
      correct_options: q.correct_options,
      position: i,
    }));

    const { error: questionsErr } = await supabase.from("arena_questions").insert(rows);
    setSaving(false);
    if (questionsErr) {
      toast.error(`Inserare întrebări eșuată: ${questionsErr.message}`);
      return;
    }
    toast.success("Test creat cu succes.");
    reset();
  };

  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <div className="flex items-center gap-3 mb-4">
        <BookOpen className="h-5 w-5 text-primary" />
        <h3 className="font-serif text-xl text-foreground">Manager Teste</h3>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titlu test"
            className="md:col-span-2 rounded-md border border-border bg-surface-bar px-4 py-2.5 text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={totalPoints}
            onChange={(e) => setTotalPoints(Number(e.target.value))}
            placeholder="Puncte totale"
            className="rounded-md border border-border bg-surface-bar px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>
        <input
          type="datetime-local"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          className="w-full rounded-md border border-border bg-surface-bar px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
        />

        <div className="space-y-4">
          {questions.map((q, qi) => (
            <div key={qi} className="rounded-md border border-border bg-surface-bar p-4 space-y-3">
              <div className="flex items-start gap-3">
                <span className="font-sans text-primary text-sm pt-2">Q{qi + 1}</span>
                <input
                  value={q.question_text}
                  onChange={(e) => updateQuestion(qi, { question_text: e.target.value })}
                  placeholder="Text întrebare"
                  className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none"
                />
                {questions.length > 1 && (
                  <Button variant="ghost"
                    type="button"
                    onClick={() => removeQuestion(qi)}
                    className="rounded-sm border border-border bg-accent-badge p-2 text-primary hover:bg-accent-badge"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={q.is_multiple}
                  onChange={(e) =>
                    updateQuestion(qi, {
                      is_multiple: e.target.checked,
                      correct_options: e.target.checked ? q.correct_options : q.correct_options.slice(0, 1),
                    })
                  }
                  className="accent-primary"
                />
                Răspuns multiplu
              </label>

              <div className="space-y-2">
                {q.options.map((opt, oi) => {
                  const isCorrect = q.correct_options.includes(opt) && opt !== "";
                  return (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type={q.is_multiple ? "checkbox" : "radio"}
                        name={`correct-${qi}`}
                        checked={isCorrect}
                        disabled={!opt.trim()}
                        onChange={() => toggleCorrect(qi, opt)}
                        className="accent-primary"
                      />
                      <input
                        value={opt}
                        onChange={(e) => updateOption(qi, oi, e.target.value)}
                        placeholder={`Opțiunea ${oi + 1}`}
                        className="flex-1 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none"
                      />
                      {q.options.length > 2 && (
                        <Button variant="ghost"
                          type="button"
                          onClick={() => removeOption(qi, oi)}
                          className="text-text-tertiary hover:text-primary"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  );
                })}
                <Button variant="ghost"
                  type="button"
                  onClick={() => addOption(qi)}
                  className="text-xs font-sans uppercase tracking-[0.2em] text-primary hover:text-primary"
                >
                  + Opțiune
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <Button variant="ghost"
            type="button"
            onClick={addQuestion}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-muted px-5 py-2.5 font-sans text-xs uppercase tracking-[0.2em] text-primary hover:bg-muted"
          >
            <Plus className="h-4 w-4" /> Întrebare ({questions.length}/10)
          </Button>
          <Button variant="ghost"
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 font-sans text-xs uppercase tracking-[0.2em] text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            <Save className="h-4 w-4" /> {saving ? "Se salvează..." : "Salvează testul"}
          </Button>
        </div>
      </form>
    </section>
  );
}
