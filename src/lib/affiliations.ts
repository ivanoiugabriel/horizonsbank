import { supabase } from "@/lib/supabase";
import { highestApprovedRole, type AffiliationRole, type ResolvedRole } from "./affiliation-rules";

export async function resolveRoles(rows: AffiliationRole[]): Promise<ResolvedRole[]> {
  const ids = Array.from(new Set(rows.flatMap((r) => r.role ? [r.role, r.role.toLowerCase()] : [])));
  if (!ids.length) return rows.map((r) => ({ ...r, level: 0, displayName: null }));
  const { data, error } = await supabase.from("roles_catalog").select("role_id, hierarchy_level, display_name").in("role_id", ids);
  if (error) throw new Error(error.message);
  const catalog = new Map((data ?? []).map((r) => [String(r.role_id), r]));
  return rows.map((r) => {
    const c = catalog.get(r.role ?? "") ?? catalog.get(r.role?.toLowerCase() ?? "");
    if (!c) throw new Error(`Rolul ${r.role ?? "necunoscut"} lipsește din roles_catalog.`);
    return { ...r, level: Number(c.hierarchy_level) || 0, displayName: c.display_name as string | null };
  });
}
export async function loadHighestRole(userId: string) {
  const { data, error } = await supabase.from("user_roles").select("*").eq("user_id", userId).eq("approval_status", "approved");
  if (error) throw new Error(error.message);
  return highestApprovedRole(await resolveRoles((data ?? []) as AffiliationRole[]));
}