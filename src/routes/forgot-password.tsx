import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase, authClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KeyRound } from "lucide-react";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Resetare parolă — Horizons Arena" },
      { name: "description", content: "Recuperează accesul la contul tău Horizons Arena." },
      { property: "og:title", content: "Resetare parolă — Horizons Arena" },
      { property: "og:description", content: "Recuperează accesul la contul tău Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    const { error } = await authClient.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/update-password`,
    });
    setLoading(false);
    if (error) {
      console.error("[forgot-password]", error);
      toast.error("Eroare: " + error.message);
      return;
    }
    setSent(true);
    toast.success("Link-ul de resetare a fost trimis!");
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md border-border/50 bg-card/50 backdrop-blur">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[hsl(var(--mh-primary))] text-[hsl(var(--mh-gold))]">
            <KeyRound className="h-6 w-6" />
          </div>
          <CardTitle className="mt-2 text-2xl">Resetare parolă</CardTitle>
          <CardDescription>
            Introdu adresa de email și îți vom trimite un link de recuperare.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                Link-ul de resetare a fost trimis la <span className="font-medium text-foreground">{email}</span>.
                Verifică inbox-ul (și folderul Spam).
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link to="/">Înapoi la conectare</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nume.prenume@exemplu.ro"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
              >
                {loading ? "Se trimite..." : "Trimite link de resetare"}
              </Button>
              <Button asChild variant="link" className="w-full">
                <Link to="/">Înapoi la conectare</Link>
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
