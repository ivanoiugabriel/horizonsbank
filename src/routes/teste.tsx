import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Clock, Award, CheckCircle2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { Roulette } from "@/components/teste/Roulette";
import { QuizModal } from "@/components/teste/QuizModal";
import { CtfGame } from "@/components/arcade/CtfGame";
import { SpotTheBug } from "@/components/arcade/SpotTheBug";
import { TreasureHunt } from "@/components/arcade/TreasureHunt";

export const Route = createFileRoute("/teste")({
  component: TestePage,
  head: () => ({
    meta: [
      { title: "Teste & Ruletă — Horizons Arena" },
      { name: "description", content: "Joacă ruleta și completează testele Arena pentru credite." },
    ],
  }),
});

type Quiz = {
  id: string;
  title: string;
  total_points: number;
  expires_at: string;
};

type Tab = "ruleta" | "teste" | "arcade";
type ArcadeTab = "enigma" | "bug" | "comori";

const ARCADE_TABS: { key: ArcadeTab; label: string }[] = [
  { key: "enigma", label: "Enigma Săptămânii" },
  { key: "bug", label: "Detectivul de Erori" },
  { key: "comori", label: "Vânătoarea de Comori" },
];

function TestePage() {
  const { session, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("ruleta");
  const [arcadeTab, setArcadeTab] = useState<ArcadeTab>("enigma");
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<Quiz | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadQuizzes = async () => {
    const { data, error } = await supabase
      .from("arena_quizzes")
      .select("id, title, total_points, expires_at")
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: true });
    if (error) {
      toast.error(`Eroare teste: ${error.message}`);
      setLoading(false);
      return;
    }
    setQuizzes((data as Quiz[]) ?? []);
    setLoading(false);
  };

  const loadAttempts = async (uid: string) => {
    const { data, error } = await supabase
      .from("arena_quiz_attempts")
      .select("quiz_id")
      .eq("user_id", uid);
    if (error) {
      toast.error(`Eroare istoric: ${error.message}`);
      return;
    }
    setTaken(new Set((data ?? []).map((r: { quiz_id: string }) => r.quiz_id)));
  };

  useEffect(() => {
    loadQuizzes();
  }, []);

  useEffect(() => {
    if (session?.user) loadAttempts(session.user.id);
  }, [session?.user?.id]);

  return (
    <main className="min-h-screen bg-midnight-deep">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        {/* Tab Navigation */}
        <div className="flex flex-row border-b border-white/10 mb-6">
          <button
            onClick={() => setActiveTab("ruleta")}
            className={`text-sm uppercase tracking-widest font-semibold px-4 py-4 transition-colors cursor-pointer border-b-2 -mb-px ${
              activeTab === "ruleta"
                ? "text-[#C6A357] border-[#C6A357]"
                : "text-white/50 border-transparent hover:text-white/80"
            }`}
          >
            Ruletă
          </button>
          <button
            onClick={() => setActiveTab("teste")}
            className={`text-sm uppercase tracking-widest font-semibold px-4 py-4 transition-colors cursor-pointer border-b-2 -mb-px ${
              activeTab === "teste"
                ? "text-[#C6A357] border-[#C6A357]"
                : "text-white/50 border-transparent hover:text-white/80"
            }`}
          >
            Teste
          </button>
          <button
            onClick={() => setActiveTab("arcade")}
            className={`text-sm uppercase tracking-widest font-semibold px-4 py-4 transition-colors cursor-pointer border-b-2 -mb-px ${
              activeTab === "arcade"
                ? "text-[#C6A357] border-[#C6A357]"
                : "text-white/50 border-transparent hover:text-white/80"
            }`}
          >
            Arcade
          </button>
        </div>

        {activeTab === "ruleta" && <Roulette />}

        {activeTab === "arcade" && (
          <section>
            <div className="flex gap-6 border-b border-white/10 w-full mb-6">
              {ARCADE_TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setArcadeTab(t.key)}
                  className={`bg-transparent pb-4 text-sm font-semibold uppercase tracking-widest transition-colors cursor-pointer border-b-2 -mb-[1px] ${
                    arcadeTab === t.key
                      ? "text-[#C6A357] border-[#C6A357]"
                      : "text-white/50 border-transparent hover:text-white/80"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {arcadeTab === "enigma" && <CtfGame />}
            {arcadeTab === "bug" && <SpotTheBug />}
            {arcadeTab === "comori" && <TreasureHunt />}
          </section>
        )}

        {activeTab === "teste" && (
          <section>
            {loading || authLoading ? (
              <p className="text-center text-white/55 py-10">Se încarcă...</p>
            ) : quizzes.length === 0 ? (
              <p className="text-center text-white/55 py-10 rounded-lg border border-white/10 bg-midnight/40">
                Niciun test activ momentan.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {quizzes.map((q) => (
                  <QuizCard
                    key={q.id}
                    quiz={q}
                    now={now}
                    completed={taken.has(q.id)}
                    signedIn={!!session?.user}
                    onOpen={() => setActive(q)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {active && session?.user && (
        <QuizModal
          quizId={active.id}
          quizTitle={active.title}
          totalPoints={active.total_points}
          userId={session.user.id}
          onClose={() => setActive(null)}
          onCompleted={() => session?.user && loadAttempts(session.user.id)}
        />
      )}
    </main>
  );
}

function QuizCard({
  quiz,
  now,
  completed,
  signedIn,
  onOpen,
}: {
  quiz: Quiz;
  now: number;
  completed: boolean;
  signedIn: boolean;
  onOpen: () => void;
}) {
  const countdown = useMemo(() => {
    const diff = new Date(quiz.expires_at).getTime() - now;
    if (diff <= 0) return "Expirat";
    const d = Math.floor(diff / 86_400_000);
    const h = Math.floor((diff % 86_400_000) / 3_600_000);
    const m = Math.floor((diff % 3_600_000) / 60_000);
    const s = Math.floor((diff % 60_000) / 1000);
    if (d > 0) return `${d}z ${h}h ${m}m`;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }, [quiz.expires_at, now]);

  const disabled = completed || !signedIn;

  return (
    <div
      className={`rounded-lg border p-5 transition-colors ${
        completed
          ? "border-emerald-400/30 bg-emerald-400/5"
          : "border-gold/30 bg-midnight/60 hover:border-gold"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-xl text-white">{quiz.title}</h3>
        {completed && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/10 border border-gold/30 px-3 py-1 text-gold font-serif uppercase tracking-[0.2em]">
          <Award className="h-3 w-3" /> {quiz.total_points} pct
        </span>
        <span className="inline-flex items-center gap-1.5 text-white/65 font-mono">
          <Clock className="h-3 w-3" /> {countdown}
        </span>
      </div>
      <button
        onClick={onOpen}
        disabled={disabled}
        className={`mt-5 w-full rounded-md px-4 py-2.5 font-serif text-xs uppercase tracking-[0.25em] transition-colors ${
          completed
            ? "bg-emerald-400/10 text-emerald-300 cursor-default"
            : !signedIn
              ? "bg-white/5 text-white/40 cursor-not-allowed"
              : "bg-gold text-midnight-deep hover:bg-gold-light"
        }`}
      >
        {completed ? "Completat" : !signedIn ? "Conectează-te" : "Începe testul"}
      </button>
    </div>
  );
}
