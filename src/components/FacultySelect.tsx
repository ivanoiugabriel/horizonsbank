import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { FACULTIES, supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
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
  const [faculty, setFaculty] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!faculty || !session?.user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ faculty })
      .eq("id", session.user.id);
    setSaving(false);
    if (error) {
      toast.error("Eroare: " + error.message);
      return;
    }
    toast.success("Facultate salvată. Așteaptă aprobarea Decanatului.");
    await refreshProfile();
  };

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <Card className="w-full max-w-lg border-border/50 bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-2xl">Bun venit la Mine Horizons</CardTitle>
          <CardDescription>
            Selectează facultatea ta pentru a finaliza înregistrarea.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select value={faculty} onValueChange={setFaculty}>
            <SelectTrigger>
              <SelectValue placeholder="Alege facultatea" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              {FACULTIES.map((f) => (
                <SelectItem key={f.code} value={f.code}>
                  <span className="font-semibold text-[hsl(var(--mh-gold))]">{f.code}</span>
                  <span className="ml-2 text-muted-foreground">— {f.name}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            disabled={!faculty || saving}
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
