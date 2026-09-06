export type TicketStatus = "nedeschis" | "deschis" | "rezolvat" | "respins";

export type TicketRow = {
  id: string;
  creator_id: string;
  ticket_type: string;
  status: TicketStatus;
  reported_user_id: string | null;
  category: string | null;
  title: string | null;
  description: string | null;
  evidence_path: string | null;
  created_at: string;
};

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  nedeschis: "Nedeschis",
  deschis: "Deschis",
  rezolvat: "Rezolvat",
  respins: "Respins",
};

export const TICKET_STATUS_CLASS: Record<TicketStatus, string> = {
  nedeschis: "border-red-900 bg-red-950/30 text-red-500",
  deschis: "border-yellow-700 bg-yellow-950/20 text-yellow-500",
  rezolvat: "border-green-900 bg-green-950/25 text-green-500",
  respins: "border-slate-700 bg-slate-900/30 text-slate-400",
};