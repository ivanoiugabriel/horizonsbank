import { createClient } from "@supabase/supabase-js";

// Dual-client setup:
// - authClient: Auth project (holds auth.users). Use ONLY for .auth methods.
// - supabase:   Gamification data project. Use for all .from()/.rpc()/storage.
// Identity tokens belong ONLY to the Auth project. Data requests use the
// Gamification project's own anon key; owner IDs are explicit query inputs.
const AUTH_URL = "https://nmwcaxxgmwybsmjjuryw.supabase.co";
const AUTH_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5td2NheHhnbXd5YnNtamp1cnl3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxNzM0MjYsImV4cCI6MjA5Mzc0OTQyNn0.nSHvrGYhIVGvl-dDIKQciM1Domj3wwVtHX2YER8poKo";
const DATA_URL = "https://aeylraqrtzbszduphcer.supabase.co";
const DATA_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFleWxyYXFydHpic3pkdXBoY2VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwMDk4NTgsImV4cCI6MjExMDU4NTg1OH0.wcn-jkyeRT9cSe5ETfiVMvdqVw1yx3B9_d1GDkeFEI8";

export const authClient = createClient(AUTH_URL, AUTH_ANON_KEY, {
  auth: {
    detectSessionInUrl: true,
    flowType: "implicit",
    autoRefreshToken: true,
    persistSession: true,
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
    storageKey: "horizons-auth",
  },
});

// Never attach the Auth project's ECC JWT to Gamification requests.
export const supabase = createClient(DATA_URL, DATA_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

export type Role = string;

export type SectorKey = "red" | "blue" | "green" | "yellow";

export type Agency = {
  id: string;
  code: string;
  name: string;
  sector?: string | null;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  username?: string | null;
  horizon_id?: number | null;
  avatar_url?: string | null;
  agency_id: string | null;
  role: Role;
  hierarchy_level?: number;
  role_resolution_error?: string | null;
  role_display_name?: string | null;
  approval_status: "pending" | "approved" | string;
  is_banned?: boolean;
  banned_until?: string | null;
  sector: string | null;
  credits: number;
  active_title: string | null;
  created_at: string;
  agency?: Agency | null;
  agency_name?: string;
  agency_code?: string;
  agency_sector?: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  amount: number;
  description: string;
  type: "earn" | "spend";
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  agency_id: string | null;
  message: string;
  read_status: boolean;
  created_at: string;
};

/** Parse a sector string like "Red Sector: Expression & Energy" into a color key. */
export function parseSectorKey(sector: string | null | undefined): SectorKey | null {
  if (!sector) return null;
  const first = sector.trim().split(/[\s:]/, 1)[0]?.toLowerCase();
  if (first === "red" || first === "blue" || first === "green" || first === "yellow") return first;
  return null;
}

export const SECTOR_TOKENS: Record<
  SectorKey,
  {
    label: string;
    hex: string;
    dotClass: string;
    borderClass: string;
    textClass: string;
    bgSoftClass: string;
  }
> = {
  red: { label: "Red Sector", hex: "var(--primary)", dotClass: "bg-accent-badge", borderClass: "border-border", textClass: "text-foreground", bgSoftClass: "bg-muted" },
  blue: { label: "Blue Sector", hex: "var(--primary)", dotClass: "bg-accent-badge", borderClass: "border-border", textClass: "text-foreground", bgSoftClass: "bg-muted" },
  green: { label: "Green Sector", hex: "var(--primary)", dotClass: "bg-accent-badge", borderClass: "border-border", textClass: "text-foreground", bgSoftClass: "bg-muted" },
  yellow: { label: "Yellow Sector", hex: "var(--primary)", dotClass: "bg-accent-badge", borderClass: "border-border", textClass: "text-foreground", bgSoftClass: "bg-muted" },
};

export const SECTOR_ORDER: SectorKey[] = ["red", "blue", "green", "yellow"];

// Listă statică de fallback (codurile sunt sincronizate cu seed-ul SQL)
export const AGENCIES: { code: string; name: string }[] = [
  { code: "FSUL", name: "Facultatea de Științe Umaniste și Litere" },
  { code: "FDSP", name: "Facultatea de Drept și Științe Politice" },
  { code: "FEA", name: "Facultatea de Economie și Afaceri" },
  { code: "FPSE", name: "Facultatea de Psihologie și Științele Educației" },
  { code: "FSN", name: "Facultatea de Științe ale Naturii" },
  { code: "FASA", name: "Facultatea de Agricultură și Științe Alimentare" },
  { code: "FAU", name: "Facultatea de Arhitectură și Urbanism" },
  { code: "FIEE", name: "Facultatea de Inginerie Electrică și Energetică" },
  { code: "FIIA", name: "Facultatea de Informatică și Inteligență Artificială" },
  { code: "FIMT", name: "Facultatea de Inginerie Mecanică și Tehnologie" },
  { code: "FIC", name: "Facultatea de Inginerie Chimică" },
  { code: "FSSK", name: "Facultatea de Științe Sportive și Kinetoterapie" },
  { code: "FMF", name: "Facultatea de Medicină și Farmacie" },
  { code: "FAVM", name: "Facultatea de Arte Vizuale și Muzică" },
  { code: "FTS", name: "Facultatea de Tehnologii Spațiale" },
  { code: "FSRI", name: "Facultatea de Studii de Război și Informații" },
];
