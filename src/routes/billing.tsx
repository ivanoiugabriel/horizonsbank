import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/billing")({
  head: () => ({
    meta: [
      { title: "Facturare — Horizons Arena" },
      { name: "description", content: "Facturile și plățile contului Horizons Arena." },
      { property: "og:title", content: "Facturare — Horizons Arena" },
      { property: "og:description", content: "Facturile și plățile contului Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="font-serif text-3xl font-bold">Facturare & Plăți</h1>
      <p className="mt-2 text-muted-foreground">Istoricul plăților și facturile vor apărea aici.</p>
    </div>
  ),
});
