import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Setări — Horizons Arena" },
      { name: "description", content: "Setările contului tău Horizons Arena." },
      { property: "og:title", content: "Setări — Horizons Arena" },
      { property: "og:description", content: "Setările contului tău Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="font-serif text-3xl font-bold">Setări</h1>
      <p className="mt-2 text-muted-foreground">Setările contului vor apărea aici.</p>
    </div>
  ),
});
