import { createFileRoute } from "@tanstack/react-router";
import { CroniciContent } from "@/components/cronici/CroniciContent";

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

function CroniciPage() {
  return (
    <main className="min-h-screen">
      <section className="section-navy px-4 py-16 md:py-20">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-serif text-4xl text-primary">Cronici</h1>
        </div>
      </section>
      <section className="section-cream px-4 py-16 md:py-20">
        <div className="mx-auto max-w-6xl">
          <CroniciContent />
        </div>
      </section>
    </main>
  );
}
