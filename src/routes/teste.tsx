import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/teste")({
  component: () => (
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="text-3xl font-bold">Teste</h1>
      <p className="mt-2 text-muted-foreground">În curând.</p>
    </div>
  ),
});
