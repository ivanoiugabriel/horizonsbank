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
  nedeschis: "border-border bg-primary text-primary-foreground",
  deschis: "border-border bg-accent-badge text-foreground",
  rezolvat: "border-border bg-accent-badge text-foreground",
  respins: "border-border bg-accent-badge text-foreground",
};