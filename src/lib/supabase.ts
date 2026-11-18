import { createClient } from "@supabase/supabase-js";

// Dual-client setup:
// - authClient: Auth project (holds auth.users). Use ONLY for .auth methods.
// - supabase:   Gamification data project. Use for all .from()/.rpc()/storage.
// Both projects share the same JWT secret, so the Auth session's access token
// is injected into every data request via the `accessToken` hook below.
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

// Always reads the current (auto-refreshed) Auth session token, so data
// requests are authenticated right after login/app load and anonymous after logout.
export const supabase = createClient(DATA_URL, DATA_ANON_KEY, {
  accessToken: async () => {
    const { data } = await authClient.auth.getSession();
    return data.session?.access_token ?? null;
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
  red: { label: "Red Sector", hex: "#DC2626", dotClass: "bg-red-600", borderClass: "border-red-600", textClass: "text-red-400", bgSoftClass: "bg-red-600/10" },
  blue: { label: "Blue Sector", hex: "#2563EB", dotClass: "bg-blue-600", borderClass: "border-blue-600", textClass: "text-blue-400", bgSoftClass: "bg-blue-600/10" },
  green: { label: "Green Sector", hex: "#16A34A", dotClass: "bg-green-600", borderClass: "border-green-600", textClass: "text-green-400", bgSoftClass: "bg-green-600/10" },
  yellow: { label: "Yellow Sector", hex: "#CA8A04", dotClass: "bg-yellow-500", borderClass: "border-yellow-500", textClass: "text-yellow-400", bgSoftClass: "bg-yellow-500/10" },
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
