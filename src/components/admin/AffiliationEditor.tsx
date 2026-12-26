import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { toast, describeError } from "@/lib/toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const IUH_SCOPE = "iuh_horizons";
export function AffiliationEditor({ target, onClose, onSuccess }: {
  target: { user_id: string; name: string; agency_id: string | null; show_in_leaderboard?: boolean | null };
  onClose: () => void; onSuccess: () => Promise<void>;
}) {
  const { user, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [agencyMode, setAgencyMode] = useState(Boolean(target.agency_id && target.show_in_leaderboard));
  const [agencyId, setAgencyId] = useState(target.agency_id ?? "");
  const [agencies, setAgencies] = useState<{ id: string; name: string; code: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    (async () => {
      let result = await supabase.from("agency").select("id, name, code").order("name");
      if (result.error || !result.data?.length) result = await supabase.from("agencies").select("id, name, code").order("name");
      if (!active) return;
      if (result.error) setError(result.error.message);
      else setAgencies(result.data ?? []);
    })().catch((failure) => { if (active) setError(describeError(failure)); });
    return () => { active = false; };
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user || (profile?.hierarchy_level ?? 0) < 100 || busy) return;
    if (!agencyMode && !IUH_SCOPE) { setError("Valoarea de afiliere IUH.Horizons trebuie confirmată înainte de salvare."); return; }
    if (agencyMode && !agencyId) { setError("Selectează agenția."); return; }
    setBusy(true); setError(null);
    try {
      const { error: rpcError } = await supabase.rpc("set_user_affiliation", {
        p_caller_id: user.id, p_target_user_id: target.user_id,
        p_affiliation_scope: agencyMode ? "agency" : IUH_SCOPE,
        p_agency_id: agencyMode ? agencyId : null, p_show_in_leaderboard: agencyMode,
      });
      if (rpcError) throw rpcError;
      toast.success("Afiliere actualizată.");
      await onSuccess(); await refreshProfile();
      await queryClient.invalidateQueries({ queryKey: ["arena", "leaderboard"] });
      onClose();
    } catch (failure) { const text = describeError(failure); setError(text); toast.error(text); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent>
    <DialogHeader><DialogTitle>Afiliere · {target.name}</DialogTitle><DialogDescription>Alege afilierea rolului global și participarea în clasamentul Arena.</DialogDescription></DialogHeader>
    <form onSubmit={save} className="space-y-4">
      <fieldset disabled={busy} className="space-y-3"><legend className="sr-only">Tip afiliere</legend>
        <Label className="flex items-center gap-3"><input type="radio" name="affiliation" checked={!agencyMode} onChange={() => setAgencyMode(false)} />Afiliere IUH.Horizons (fără clasament)</Label>
        <Label className="flex items-center gap-3"><input type="radio" name="affiliation" checked={agencyMode} onChange={() => setAgencyMode(true)} />Afiliat agenției (vizibil în clasament)</Label>
      </fieldset>
      {agencyMode && <div><Label htmlFor="affiliation-agency">Agenția afiliată</Label><select id="affiliation-agency" className="mt-2 w-full rounded-sm border border-border bg-card p-3 text-sm text-foreground" value={agencyId} onChange={(e) => setAgencyId(e.target.value)} required disabled={busy}><option value="">Selectează agenția</option>{agencies.map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></div>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy || (!agencyMode && !IUH_SCOPE)}>{busy ? "Se salvează…" : "Salvează afilierea"}</Button>
    </form>
  </DialogContent></Dialog>;
}