import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/billing")({
  component: () => (
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="text-3xl font-bold">Facturare & Plăți</h1>
      <p className="mt-2 text-muted-foreground">Istoricul plăților și facturile vor apărea aici.</p>
    </div>
  ),
});
