import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/settings")({
  component: () => (
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="text-3xl font-bold">Setări</h1>
      <p className="mt-2 text-muted-foreground">Setările contului vor apărea aici.</p>
    </div>
  ),
});
