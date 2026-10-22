import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Roulette } from "@/components/teste/Roulette";
import { CtfGame } from "@/components/arcade/CtfGame";
import { SpotTheBug } from "@/components/arcade/SpotTheBug";
import { TreasureHunt } from "@/components/arcade/TreasureHunt";
import { CroniciContent } from "@/components/cronici/CroniciContent";

export const Route = createFileRoute("/teste")({
  component: TestePage,
  head: () => ({
    meta: [
      { title: "Ruletă, Cronici & Jocuri — Horizons Arena" },
      { name: "description", content: "Ruletă, Cronici și jocurile Arena: enigma săptămânii, detectivul de erori și vânătoarea de comori." },
      { property: "og:title", content: "Ruletă, Cronici & Jocuri — Horizons Arena" },
      { property: "og:description", content: "Câștigă credite pe Arena: ruletă, enigma săptămânii și mai multe mini-jocuri." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Tab = "ruleta" | "cronici" | "enigma" | "bug" | "comori";

const TABS: { key: Tab; label: string }[] = [
  { key: "ruleta", label: "Ruletă" },
  { key: "cronici", label: "Cronici" },
  { key: "enigma", label: "Enigma Săptămânii" },
  { key: "bug", label: "Detectivul de Erori" },
  { key: "comori", label: "Vânătoarea de Comori" },
];

function TestePage() {
  const [activeTab, setActiveTab] = useState<Tab>("ruleta");

  return (
    <main className="min-h-screen bg-midnight-deep">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        {/* Tab Navigation */}
        <div className="flex flex-row gap-6 border-b border-white/10 w-full mb-6 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`whitespace-nowrap text-sm uppercase tracking-widest font-semibold px-2 py-4 transition-colors cursor-pointer border-b-2 -mb-px ${
                activeTab === t.key
                  ? "text-[#C6A357] border-[#C6A357]"
                  : "text-white/50 border-transparent hover:text-white/80"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "ruleta" && <Roulette />}

        {activeTab === "cronici" && <CroniciContent />}

        {activeTab === "enigma" && <CtfGame />}

        {activeTab === "bug" && <SpotTheBug />}

        {activeTab === "comori" && <TreasureHunt />}
      </div>
    </main>
  );
}
