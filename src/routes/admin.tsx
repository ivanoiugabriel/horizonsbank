import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Profile, type Faculty } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { RefreshCw, Search, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  dean: "Decan",
  secretary: "Secretariat",
  student: "Student",
};

function AdminPage() {
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Profile[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [q, setQ] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const isAdmin = profile?.role === "admin";
  const isStaff = isAdmin || profile?.role === "dean" || profile?.role === "secretary";

  useEffect(() => {
    if (!loading && profile && !isStaff) navigate({ to: "/" });
  }, [loading, profile, isStaff, navigate]);

  useEffect(() => {
    supabase
      .from("faculties")
      .select("*")
      .order("code")
      .then(({ data }) => setFaculties((data as Faculty[]) ?? []));
  }, []);

  const facMap = useMemo(() => {
    const m = new Map<string, Faculty>();
    faculties.forEach((f) => m.set(f.id, f));
    return m;
  }, [faculties]);

  const load = async () => {
    setFetching(true);
    setFetchError(null);
    // Admin: fără filtre (RLS permite vizualizarea tuturor).
    // Dean/Secretary: RLS restrânge automat la facultatea proprie.
    let query = supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    if (!isAdmin && profile?.faculty_id) {
      // Filtru explicit suplimentar pentru staff de facultate.
      query = query.eq("faculty_id", profile.faculty_id);
    }
    const { data, error } = await query;
    setFetching(false);
    if (error) {
      console.error("[admin] eroare la încărcarea profilurilor:", error);
      setFetchError(error.message);
      setStudents([]);
      toast.error("Eroare la încărcarea cererilor: " + error.message);
      return;
    }
    setStudents((data as Profile[]) ?? []);
  };

  useEffect(() => {
    if (isStaff) load();
  }, [isStaff]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return students;
    return students.filter((p) => {
      const fac = p.faculty_id ? facMap.get(p.faculty_id) : null;
      return (
        p.email.toLowerCase().includes(s) ||
        (p.full_name ?? "").toLowerCase().includes(s) ||
        (fac?.code.toLowerCase().includes(s) ?? false) ||
        (fac?.name.toLowerCase().includes(s) ?? false)
      );
    });
  }, [students, q, facMap]);

  const pending = filtered.filter((p) => p.approval_status === "pending" && p.role === "student");
  const approved = filtered.filter((p) => p.approval_status === "approved" && p.role === "student");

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

  if (loading || !isStaff) return null;

  const facLabel = (id: string | null) => {
    if (!id) return "Fără facultate";
    const f = facMap.get(id);
    return f ? `${f.code} — ${f.name}` : "—";
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-7 w-7 text-[hsl(var(--mh-gold))]" />
        <h1 className="text-3xl font-bold tracking-tight">Staff Dashboard</h1>
        <Badge variant="secondary" className="ml-2">
          {ROLE_LABELS[profile!.role]}
        </Badge>
      </div>
      <p className="mt-1 text-muted-foreground">
        {isAdmin
          ? "Vezi și aprobă cereri din toate facultățile."
          : `Vezi și aprobă cererile facultății tale: ${facLabel(profile!.faculty_id)}.`}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isAdmin ? "Caută email, nume sau facultate..." : "Caută email sau nume..."}
            className="pl-9"
          />
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={fetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${fetching ? "animate-spin" : ""}`} />
          Reîmprospătează
        </Button>
      </div>

      {fetchError && (
        <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Nu am putut încărca lista: {fetchError}. Verifică politicile RLS din Supabase pentru tabelul <code>profiles</code>.
        </div>
      )}

      <Card className="mt-6 border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Cereri în așteptare
            <Badge variant="secondary">{pending.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {pending.length === 0 && !fetchError && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {fetching ? "Se încarcă..." : "Nicio cerere în așteptare."}
            </p>
          )}
          )}
          {pending.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 bg-background/50 p-4"
            >
              <div>
                <p className="font-medium">{p.full_name ?? p.email}</p>
                <p className="text-xs text-muted-foreground">
                  {p.email} · {facLabel(p.faculty_id)}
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
                  {p.email} · {facLabel(p.faculty_id)}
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
