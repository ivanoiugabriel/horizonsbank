import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { FacultySelect } from "@/components/FacultySelect";
import { GraduationCap, Wallet, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return <div className="p-12 text-center text-muted-foreground">Se încarcă...</div>;
  }

  if (!session) return <Landing />;
  if (session && profile && !profile.faculty) return <FacultySelect />;

  return (
    <main className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">
        Bună, <span className="text-[hsl(var(--mh-gold))]">{profile?.full_name ?? profile?.email}</span>
      </h1>
      <p className="mt-2 text-muted-foreground">
        Facultatea: <span className="font-semibold text-foreground">{profile?.faculty}</span>
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <FeatureCard
          to="/banca"
          icon={<Wallet className="h-6 w-6" />}
          title="Bancă"
          desc="Gestionează creditele Horizons și vezi istoricul tranzacțiilor."
        />
        <FeatureCard
          to="/card-game"
          icon={<Sparkles className="h-6 w-6" />}
          title="Card Game"
          desc="Colecționează cărți TCG și schimbă creditele pe recompense."
        />
        <FeatureCard
          to="/"
          icon={<GraduationCap className="h-6 w-6" />}
          title="Universitate"
          desc="Profilul tău academic și informații despre facultate."
        />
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
    <Link to={to}>
      <Card className="group h-full border-border/50 bg-card/50 transition-all hover:border-[hsl(var(--mh-gold))]/50 hover:shadow-lg hover:shadow-[hsl(var(--mh-gold))]/10">
        <CardContent className="p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[hsl(var(--mh-primary))] text-[hsl(var(--mh-gold))] transition-colors group-hover:bg-[hsl(var(--mh-gold))] group-hover:text-[hsl(var(--mh-primary))]">
            {icon}
          </div>
          <h3 className="mt-4 text-lg font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

function Landing() {
  return (
    <main className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--mh-primary))] via-background to-background" />
      <div className="relative mx-auto max-w-5xl px-4 py-24 text-center">
        <div className="inline-flex rounded-full border border-[hsl(var(--mh-gold))]/30 bg-[hsl(var(--mh-gold))]/10 px-4 py-1.5 text-xs font-medium text-[hsl(var(--mh-gold))]">
          Mine Horizons · Ecosistem studențesc
        </div>
        <h1 className="mt-6 text-5xl font-bold tracking-tight md:text-7xl">
          Învață. Câștigă.{" "}
          <span className="bg-gradient-to-r from-[hsl(var(--mh-gold))] to-[hsl(var(--mh-gold-light))] bg-clip-text text-transparent">
            Colecționează.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Conectează-te cu contul tău Google pentru a-ți activa profilul de student și pentru a
          accesa banca de credite Horizons.
        </p>
      </div>
    </main>
  );
}
