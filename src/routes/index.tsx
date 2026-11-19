import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { AgencySelect } from "@/components/AgencySelect";
import { GraduationCap, Wallet, Sparkles, ShieldCheck, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const AUTH_SITE_URL = "https://horizons-auth.lovable.app";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Horizons Arena" },
      { name: "description", content: "Contul tău Horizons Arena: credite, magazin și jocurile comunității." },
      { property: "og:title", content: "Horizons Arena" },
      { property: "og:description", content: "Contul tău Horizons Arena: credite, magazin și jocurile comunității." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function redirectToAuth() {
  if (typeof window === "undefined") return;
  const currentUrl = encodeURIComponent(window.location.href);
  window.location.href = `${AUTH_SITE_URL}?return_url=${currentUrl}`;
}

function Home() {
  const { session, profile, loading, isOptimisticallyLoggingIn } = useAuth();

  if (loading || isOptimisticallyLoggingIn) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-white/60 font-serif uppercase tracking-[0.3em] text-xs">
        <Loader2 className="h-4 w-4 animate-spin" />
        Se încarcă…
      </div>
    );
  }

  if (!session) return <SsoLanding />;
  if (session && profile && (!profile.agency_id || !profile.full_name)) return <AgencySelect />;

  return <Dashboard />;
}

function SsoLanding() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-20 text-center text-white">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-sm border border-gold/40 bg-midnight text-gold">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <p className="font-serif text-[10px] uppercase tracking-[0.4em] text-gold">Horizons Ecosystem</p>
      <h1 className="mt-3 font-serif text-4xl md:text-5xl">
        Bine ai venit la <span className="text-gold">Horizons Profile</span>
      </h1>
      <p className="mt-4 max-w-md text-sm text-white/65">
        Conectează-te o singură dată în portalul Horizons Auth pentru a accesa Profile, Arena, University și Card Game.
      </p>
      <button
        onClick={redirectToAuth}
        className="mt-8 inline-flex items-center gap-2 rounded-sm border border-gold/60 bg-gold/10 px-6 py-3 font-serif text-xs uppercase tracking-[0.3em] text-gold transition-colors hover:bg-gold hover:text-midnight"
      >
        Sign In with Horizons SSO
      </button>
    </div>
  );
}

function Dashboard() {
  const { profile } = useAuth();
  const [agencyName, setAgencyName] = useState<string>("");

  useEffect(() => {
    if (!profile?.agency_id) return;
    supabase
      .from("agency")
      .select("code, name")
      .eq("id", profile.agency_id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setAgencyName(`${data.code} — ${data.name}`);
      });
  }, [profile?.agency_id]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 text-white">
      <h1 className="font-serif text-4xl tracking-tight">
        Bună, <span className="text-gold">{profile?.full_name ?? profile?.email}</span>
      </h1>
      <p className="mt-2 text-white/60">
        Agenția: <span className="font-semibold text-white">{agencyName || "—"}</span>
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <FeatureCard to="/banca" icon={<Wallet className="h-6 w-6" />} title="Bancă" desc="Gestionează creditele Horizons și vezi istoricul tranzacțiilor." />
        <FeatureCard to="/magazin" icon={<Sparkles className="h-6 w-6" />} title="Magazin" desc="Cheltuie creditele Horizons pe titluri, scutiri și cosmetice." />
        <FeatureCard to="/profil" icon={<GraduationCap className="h-6 w-6" />} title="Profil" desc="Profilul tău academic și informații despre agenție." />
      </div>
    </main>
  );
}

function FeatureCard({
  to,
  icon,
  title,
  desc,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Link to={to as never}>
      <div className="group h-full rounded-lg border border-white/10 bg-midnight/40 p-6 transition-all hover:border-gold/50 hover:bg-midnight/60">
        <div className="flex h-12 w-12 items-center justify-center rounded-sm border border-gold/40 bg-midnight text-gold transition-colors group-hover:bg-gold group-hover:text-midnight">
          {icon}
        </div>
        <h3 className="mt-4 font-serif text-lg text-white">{title}</h3>
        <p className="mt-1 text-sm text-white/60">{desc}</p>
      </div>
    </Link>
  );
}
