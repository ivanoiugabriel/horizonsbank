import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock } from "lucide-react";
import { toast } from "@/lib/toast";

export function EmailLogin() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    if (mode === "signup" && password.length < 6) {
      toast.error("Parola trebuie să aibă minim 6 caractere.");
      return;
    }
    setLoading(true);
    const res =
      mode === "signin"
        ? await signIn(email.trim().toLowerCase(), password)
        : await signUp(email.trim().toLowerCase(), password, fullName.trim());
    setLoading(false);
    if (res.error) {
      toast.error("Eroare: " + res.error);
      return;
    }
    toast.success(mode === "signin" ? "Conectat cu succes" : "Cont creat. Te-ai conectat automat.");
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md border-border/50 bg-card/50 backdrop-blur">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[hsl(var(--mh-primary))] text-[hsl(var(--mh-gold))]">
            <Lock className="h-6 w-6" />
          </div>
          <CardTitle className="mt-2 text-2xl">Mine Horizons — Student</CardTitle>
          <CardDescription>Conectează-te cu email și parolă sau creează un cont nou.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={mode} onValueChange={(v) => setMode(v as "signin" | "signup")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Conectare</TabsTrigger>
              <TabsTrigger value="signup">Cont nou</TabsTrigger>
            </TabsList>
            <TabsContent value={mode}>
              <form onSubmit={submit} className="mt-4 space-y-4">
                {mode === "signup" && (
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Nume complet</Label>
                    <Input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ion Popescu"
                    />
                  </div>
                )}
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
                <div className="space-y-2">
                  <Label htmlFor="password">Parolă</Label>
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
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
                >
                  {loading ? "Se procesează..." : mode === "signin" ? "Conectare" : "Creează cont"}
                </Button>
                {mode === "signin" && (
                  <div className="text-center">
                    <Link
                      to="/forgot-password"
                      className="text-sm text-muted-foreground underline-offset-4 hover:text-[hsl(var(--mh-gold))] hover:underline"
                    >
                      Ți-ai uitat parola?
                    </Link>
                  </div>
                )}
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
