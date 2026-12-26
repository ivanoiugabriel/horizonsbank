export type AffiliationRole = {
  user_id: string;
  role: string | null;
  approval_status: string;
  agency_id: string | null;
  show_in_leaderboard?: boolean | null;
  arena_leaderboard_eligible?: boolean | null;
};
export type ResolvedRole = AffiliationRole & { level: number; displayName: string | null };
export const GLOBAL_AFFILIATION_ROLES = ["ceo", "secretar_general", "secretar_general_interimar", "it", "it_interimar"];
export const hasGlobalAffiliation = (role: string | null) => GLOBAL_AFFILIATION_ROLES.includes(role?.toLowerCase() ?? "");
export function highestApprovedRole(roles: ResolvedRole[]): ResolvedRole | null {
  return roles.filter((r) => r.approval_status === "approved").reduce<ResolvedRole | null>((best, r) => !best || r.level > best.level ? r : best, null);
}
export function leaderboardEligible(roles: AffiliationRole[]): boolean {
  const approved = roles.filter((r) => r.approval_status === "approved");
  if (!approved.length) return false;
  const global = approved.filter((r) => hasGlobalAffiliation(r.role));
  return global.length ? global.some((r) => Boolean(r.agency_id) && (r.show_in_leaderboard === true || r.arena_leaderboard_eligible === true)) : true;
}
export const monthlyHc = (level: number) => Number.isFinite(level) && level > 0 ? level * 10 : 0;
export const indicativeEur = (hc: number) => hc / 10;
export const canRunPayroll = (level: number) => level >= 100;
export const validPayrollMonth = (month: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
export function affiliationLabel(role: AffiliationRole | null, agencyName: string | null | undefined) {
  return role && hasGlobalAffiliation(role.role) && !role.agency_id ? "IUH.Horizons" : agencyName ?? "Neatribuită";
}