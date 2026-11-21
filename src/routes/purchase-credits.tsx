import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard } from "lucide-react";

export const Route = createFileRoute("/purchase-credits")({
  head: () => ({
    meta: [
      { title: "Cumpără Credite — Horizons Arena" },
      { name: "description", content: "Pachetele de credite disponibile în Horizons Arena." },
      { property: "og:title", content: "Cumpără Credite — Horizons Arena" },
      { property: "og:description", content: "Pachetele de credite disponibile în Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PurchaseCredits,
});

const PACKAGES = [
  { name: "Starter", credits: 100, price: "4.99 €" },
  { name: "Popular", credits: 500, price: "19.99 €" },
  { name: "Pro", credits: 1500, price: "49.99 €" },
];

function PurchaseCredits() {
  return (
    <main className="min-h-screen">
      <section className="section-navy px-4 py-16 md:py-20">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <CreditCard className="h-7 w-7 text-primary" />
          <h1 className="font-serif text-3xl font-bold">Cumpără Credite</h1>
        </div>
      </section>
      <section className="section-cream px-4 py-16 md:py-20">
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-3">
          {PACKAGES.map((p) => (
            <Card key={p.name}>
              <CardContent className="p-6 text-center">
                <h2 className="font-serif text-lg font-semibold">{p.name}</h2>
                <p className="mt-2 text-3xl font-bold text-primary">{p.credits}</p>
                <p className="text-sm text-muted-foreground">credite</p>
                <p className="mt-3 text-xl font-semibold">{p.price}</p>
                <Button className="mt-4 w-full">Cumpără</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
