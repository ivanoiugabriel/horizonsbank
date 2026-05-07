import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Profile } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

function AdminPage() {
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Profile[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!loading && profile && profile.role !== "admin") {
      navigate({ to: "/" });
    }
  }, [loading, profile, navigate]);

  const load = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    setStudents((data as Profile[]) ?? []);
  };

  useEffect(() => {
    if (profile?.role === "admin") load();
  }, [profile?.role]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return students;
    return students.filter(
      (p) =>
        p.email.toLowerCase().includes(s) ||
        (p.full_name ?? "").toLowerCase().includes(s) ||
        (p.faculty ?? "").toLowerCase().includes(s),
    );
  }, [students, q]);

  const pending = filtered.filter((p) => p.approval_status === "pending");
  const approved = filtered.filter((p) => p.approval_status === "approved");

  const approve = async (id: string, email: string) => {
    const { error } = await supabase
      .from("profiles")
      .update({ approval_status: "approved" })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await supabase.from("notifications").insert({
      user_id: id,
      message: "Contul tău a fost aprobat. Bun venit!",
    });
    toast.success(`${email} aprobat`);
    load();
  };

  if (loading || profile?.role !== "admin") return null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-7 w-7 text-[hsl(var(--mh-gold))]" />
        <h1 className="text-3xl font-bold tracking-tight">Panou Admin</h1>
      </div>
      <p className="mt-1 text-muted-foreground">Gestionează cererile studenților.</p>

      <div className="relative mt-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Caută după email, nume sau facultate..."
          className="pl-9"
        />
      </div>

      <Card className="mt-6 border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Cereri în așteptare
            <Badge variant="secondary">{pending.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {pending.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Nicio cerere în așteptare.</p>
          )}
          {pending.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 bg-background/50 p-4"
            >
              <div>
                <p className="font-medium">{p.full_name ?? p.email}</p>
                <p className="text-xs text-muted-foreground">
                  {p.email} · {p.faculty ?? "Fără facultate"}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => approve(p.id, p.email)}
                className="bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
              >
                Aprobă
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="mt-6 border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Studenți aprobați
            <Badge variant="secondary">{approved.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {approved.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 bg-background/50 p-3"
            >
              <div>
                <p className="text-sm font-medium">{p.full_name ?? p.email}</p>
                <p className="text-xs text-muted-foreground">
                  {p.email} · {p.faculty ?? "—"}
                </p>
              </div>
              <Badge className="bg-emerald-500/15 text-emerald-400">Aprobat</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}
