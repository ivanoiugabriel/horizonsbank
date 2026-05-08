import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export function EmailLogin() {
  const { signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSending(true);
    const { error } = await signInWithEmail(email.trim().toLowerCase());
    setSending(false);
    if (error) {
      toast.error("Eroare: " + error);
      return;
    }
    setSent(true);
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md border-border/50 bg-card/50 backdrop-blur">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[hsl(var(--mh-primary))] text-[hsl(var(--mh-gold))]">
            <Mail className="h-6 w-6" />
          </div>
          <CardTitle className="mt-2 text-2xl">Conectare Mine Horizons</CardTitle>
          <CardDescription>
            Introdu adresa de email. Vei primi un link magic pentru autentificare.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
              <p className="font-semibold">Verifică-ți inbox-ul</p>
              <p className="text-sm text-muted-foreground">
                Am trimis un link de autentificare către <span className="text-foreground">{email}</span>.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email instituțional sau personal</Label>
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
                disabled={sending}
                className="w-full bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
              >
                {sending ? "Se trimite..." : "Trimite link magic"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
