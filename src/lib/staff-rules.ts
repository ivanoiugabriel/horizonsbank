// Pure RBAC rules for the staff dashboard. The database (RLS + RPCs) remains the
// real authority; these only decide what the UI shows.
export type StaffTab = "economie" | "cronici" | "arcade" | "tichete";

export const FALLBACK_LEVELS: Record<string, number> = {
  rector: 100,
  prorector: 95,
  secretar_general: 90,
  decan: 80,
  prodecan: 70,
  secretar: 60,
};

export const MIN_STAFF_LEVEL = 60;
export const isGlobal = (level: number) => level >= 90;
export const canTransferHc = (level: number) => level >= 95;
export const canAddDosar = (level: number) => level >= 80;

export function visibleTabs(level: number): StaffTab[] {
  const tabs: StaffTab[] = [];
  if (level >= 60) tabs.push("economie");
  if (level >= 80) tabs.push("cronici");
  if (level >= 90) tabs.push("arcade");
  if (level >= 60) tabs.push("tichete");
  return tabs;
}

/** Global staff see everything; local staff only rows from their own agency. */
export function inScope(level: number, myAgency: string | null, rowAgency: string | null | undefined) {
  if (isGlobal(level)) return true;
  return Boolean(myAgency) && rowAgency === myAgency;
}
