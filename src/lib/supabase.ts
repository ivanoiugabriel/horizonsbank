import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://nmwcaxxgmwybsmjjuryw.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5td2NheHhnbXd5YnNtamp1cnl3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxNzM0MjYsImV4cCI6MjA5Mzc0OTQyNn0.nSHvrGYhIVGvl-dDIKQciM1Domj3wwVtHX2YER8poKo";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: typeof window !== "undefined",
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export type Role = "admin" | "dean" | "secretary" | "student";

export type Faculty = { id: string; code: string; name: string };

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  faculty_id: string | null;
  role: Role;
  approval_status: "pending" | "approved";
  credits: number;
  active_title: string | null;
  created_at: string;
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
  faculty_id: string | null;
  message: string;
  read_status: boolean;
  created_at: string;
};

// Listă statică de fallback (codurile sunt sincronizate cu seed-ul SQL)
export const FACULTIES: { code: string; name: string }[] = [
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
