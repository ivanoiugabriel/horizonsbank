import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/card-game")({
  component: CardGamePage,
});

function CardGamePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Card Game</h1>
      <p className="mt-1 text-muted-foreground">Colecția ta de cărți TCG (în curând).</p>
      <Card className="mt-8 border-border/50 bg-card/50">
        <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
          <Sparkles className="h-10 w-10 text-[hsl(var(--mh-gold))]" />
          <p className="text-lg font-semibold">În curând</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Această secțiune va fi conectată la al treilea site din ecosistemul Mine Horizons.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
