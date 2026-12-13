import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { AgencySelect } from "@/components/AgencySelect";
import { GraduationCap, Wallet, Sparkles, Loader2 } from "lucide-react";
import { redirectToPortalSignIn } from "@/lib/ssoSession";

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
  redirectToPortalSignIn();
}

function Home() {
  const { session, profile, loading, isOptimisticallyLoggingIn } = useAuth();

  if (loading || isOptimisticallyLoggingIn) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-muted-foreground font-sans uppercase tracking-[0.3em] text-xs">
        <Loader2 className="h-4 w-4 animate-spin" />
        Se încarcă…
      </div>
    );
  }

  if (!session) return <Dashboard />;
  if (session && profile && (!profile.agency_id || !profile.full_name)) return <AgencySelect />;

  return <Dashboard />;
}

function Dashboard() {
  const { profile, session } = useAuth();
  const agencyName = profile?.agency ? `${profile.agency.code} — ${profile.agency.name}` : "";

  return (
    <main className="min-h-screen">
      <section className="section-navy px-4 py-16 md:py-20">
        <div className="mx-auto max-w-7xl">
          {session ? (
            <>
              <h1 className="font-serif text-4xl tracking-normal">
                Bună, <span className="text-primary">{profile?.full_name ?? profile?.email}</span>
              </h1>
              <p className="mt-2 text-muted-foreground">
                Agenția: <span className="font-semibold text-foreground">{agencyName || "—"}</span>
                {profile?.role_display_name ? <> · Rol: <span className="font-semibold text-foreground">{profile.role_display_name}</span></> : null}
              </p>
            </>
          ) : (
            <>
              <h1 className="font-serif text-4xl tracking-normal">
                Bine ai venit în <span className="text-primary">Horizons Arena</span>
              </h1>
              <p className="mt-2 text-muted-foreground">
                Explorează clasamentul, magazinul și jocurile. Autentifică-te pentru a câștiga credite.
              </p>
              <Button onClick={redirectToAuth} className="mt-6 bg-primary text-primary-foreground hover:bg-primary-hover">
                Autentificare
              </Button>
            </>
          )}
        </div>
      </section>

      <section className="section-cream px-4 py-16 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-3">
          <FeatureCard to="/banca" icon={<Wallet className="h-6 w-6" />} title="Bancă" desc="Gestionează creditele Horizons și vezi istoricul tranzacțiilor." />
          <FeatureCard to="/magazin" icon={<Sparkles className="h-6 w-6" />} title="Magazin" desc="Cheltuie creditele Horizons pe titluri, scutiri și cosmetice." />
          <FeatureCard to="/profil" icon={<GraduationCap className="h-6 w-6" />} title="Profil" desc="Profilul tău academic și informații despre agenție." />
        </div>
      </section>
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
      <div className="group h-full rounded-lg border border-border bg-card p-6 transition-all hover:border-border hover:bg-muted">
        <div className="flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-card text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          {icon}
        </div>
        <h3 className="font-serif mt-4  text-lg text-foreground">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
      </div>
    </Link>
  );
}
