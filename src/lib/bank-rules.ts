export function validateHcAmount(amount: number, balance?: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Introdu o sumă HC mai mare decât zero.";
  if (balance !== undefined && amount > balance) return "Sold insuficient pentru această sumă.";
  return null;
}

export const canTopUpDirectly = (level: number) => level >= 95;

export function bankRpcRequest(input: {
  action: "add" | "send"; userId: string; level: number; amount: number;
  balance: number; targetUserId?: string; username?: string; note: string;
}) {
  if (!input.userId) throw new Error("Conectează-te pentru a efectua operațiunea.");
  if (input.action === "add" && !canTopUpDirectly(input.level)) {
    throw new Error("Adăugările manuale de HC necesită autorizarea Rectorului / Prorectorului.");
  }
  const invalid = validateHcAmount(input.amount, input.action === "send" ? input.balance : undefined);
  if (invalid) throw new Error(invalid);
  if (input.action === "add") return {
    name: "bank_admin_topup_hc",
    args: { p_caller_id: input.userId, p_target_user: input.targetUserId ?? input.userId,
      p_amount: input.amount, p_description: input.note.trim() },
  };
  if (!input.username?.trim()) throw new Error("Selectează un student cu username ca destinatar.");
  if (input.targetUserId === input.userId) throw new Error("Nu poți transfera HC către tine.");
  return {
    name: "bank_transfer_hc_by_username",
    args: { p_sender_id: input.userId, p_recipient_username: input.username,
      p_amount: input.amount, p_note: input.note.trim() },
  };
}

export const CARD_SECTORS = [
  { id: "classic", title: "IUH.Horizons Classic", agencies: [] },
  { id: "red", title: "Sectorul Roșu — Expresie și Energie", agencies: [
    ["ASL", "Științe și Litere"], ["AAV", "Arte Vizuale"], ["ASK", "Sport și Kinetoterapie"], ["ASI", "Strategie și Informații"],
  ] },
  { id: "blue", title: "Sectorul Albastru — Tehnologie și Logică", agencies: [
    ["AIA", "Informatică și Algoritmi"], ["AEE", "Electronică și Energie"], ["AMT", "Mecanică și Tehnologie"], ["AST", "Spațiu și Tehnologie"],
  ] },
  { id: "green", title: "Sectorul Verde — Vitalitate și Resurse", agencies: [
    ["AMF", "Medicină și Farmacie"], ["ASN", "Științe Naturale"], ["AAS", "Agricultură și Sustenabilitate"], ["ACI", "Chimie Industrială"],
  ] },
  { id: "yellow", title: "Sectorul Galben — Comenzi și Gestionare", agencies: [
    ["ADP", "Diplomație și Politică"], ["AEA", "Economie și Afaceri"], ["APE", "Psihologie și Educație"], ["AAU", "Arhitectură și Urbanism"],
  ] },
] as const;

export function resolveCardTheme(value: string) {
  const [sectorId, agency, glow] = value.split(":");
  const sector = CARD_SECTORS.find((s) => s.id === sectorId) ?? CARD_SECTORS[0];
  const agencyCode = sector.agencies.some(([code]) => code === agency) ? agency : undefined;
  return { sector, agencyCode, glow: glow === "glow" };
}