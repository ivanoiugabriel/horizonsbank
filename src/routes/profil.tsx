import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/profil")({
  component: Profil,
});

function Profil() {
  const { profile } = useAuth();
  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-bold">Profilul Meu</h1>
      <div className="mt-6 space-y-2 text-sm">
        <div><span className="text-muted-foreground">Nume:</span> {profile?.full_name ?? "—"}</div>
        <div><span className="text-muted-foreground">Email:</span> {profile?.email ?? "—"}</div>
        <div><span className="text-muted-foreground">Credite:</span> {profile?.credits ?? 0}</div>
        <div><span className="text-muted-foreground">Rol:</span> {profile?.role ?? "—"}</div>
      </div>
    </div>
  );
}
