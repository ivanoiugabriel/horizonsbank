import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase, authClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock } from "lucide-react";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/update-password")({
  head: () => ({
    meta: [
      { title: "Actualizare parolă — Horizons Arena" },
      { name: "description", content: "Actualizează parola contului tău Horizons Arena." },
      { property: "og:title", content: "Actualizare parolă — Horizons Arena" },
      { property: "og:description", content: "Actualizează parola contului tău Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UpdatePasswordPage,
});

function UpdatePasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // La click pe link-ul din email, Supabase setează sesiunea de tip "recovery"
    // automat (detectSessionInUrl: true). Așteptăm hidratarea ei.
    const { data: sub } = authClient.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    authClient.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Parola trebuie să aibă minim 6 caractere.");
      return;
    }
    if (password !== confirm) {
      toast.error("Parolele nu se potrivesc.");
      return;
    }
    setLoading(true);
    const { error } = await authClient.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      console.error("[update-password]", error);
      toast.error("Eroare: " + error.message);
      return;
    }
    toast.success("Parola a fost actualizată!");
    navigate({ to: "/" });
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md border-border/50 bg-card/50 backdrop-blur">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[hsl(var(--mh-primary))] text-[hsl(var(--mh-gold))]">
            <Lock className="h-6 w-6" />
          </div>
          <CardTitle className="mt-2 text-2xl">Setează o parolă nouă</CardTitle>
          <CardDescription>
            {ready
              ? "Introdu noua parolă pentru contul tău."
              : "Se validează link-ul de recuperare..."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Parolă nouă</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minim 6 caractere"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirmă parola</Label>
              <Input
                id="confirm"
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              disabled={loading || !ready}
              className="w-full bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
            >
              {loading ? "Se actualizează..." : "Actualizează parola"}
            </Button>
            <Button asChild variant="link" className="w-full">
              <Link to="/">Înapoi la conectare</Link>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
