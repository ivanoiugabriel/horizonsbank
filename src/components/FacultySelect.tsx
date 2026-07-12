import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Faculty } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export function FacultySelect() {
  const { session, refreshProfile } = useAuth();
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [facultyId, setFacultyId] = useState("");
  const [fullName, setFullName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from("faculties")
      .select("*")
      .order("code")
      .then(({ data }) => setFaculties((data as Faculty[]) ?? []));
  }, []);

  const submit = async () => {
    if (!facultyId || !fullName.trim() || !session?.user) return;
    setSaving(true);
    // Identity (full_name) lives on profiles, hierarchy (faculty_id) on user_roles.
    const uid = session.user.id;
    const email = session.user.email ?? "";
    const [{ error: profErr }, { error: roleErr }] = await Promise.all([
      supabase
        .from("profiles")
        .update({ full_name: fullName.trim() })
        .eq("id", uid),
      supabase
        .from("user_roles")
        .upsert(
          {
            user_id: uid,
            faculty_id: facultyId,
            role: "student_licentiat",
            approval_status: "pending",
            email,
          },
          { onConflict: "user_id" },
        ),
    ]);
    setSaving(false);
    const error = profErr ?? roleErr;
    if (error) {
      toast.error("Eroare: " + error.message);
      return;
    }
    toast.success("Cerere trimisă. Așteaptă aprobarea Decanatului.");
    await refreshProfile();
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-lg border-border/50 bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-2xl">Bun venit la Mine Horizons</CardTitle>
          <CardDescription>
            Completează datele pentru a finaliza înregistrarea.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nume complet</Label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ion Popescu"
            />
          </div>
          <div className="space-y-2">
            <Label>Facultate</Label>
            <Select value={facultyId} onValueChange={setFacultyId}>
              <SelectTrigger>
                <SelectValue placeholder="Alege facultatea" />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {faculties.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    <span className="font-semibold text-[hsl(var(--mh-gold))]">{f.code}</span>
                    <span className="ml-2 text-muted-foreground">— {f.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            disabled={!facultyId || !fullName.trim() || saving}
            onClick={submit}
            className="w-full bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
          >
            {saving ? "Se trimite..." : "Trimite cererea"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
