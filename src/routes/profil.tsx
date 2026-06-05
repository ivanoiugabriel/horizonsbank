import { createFileRoute, Link } from "@tanstack/react-router";
import { Wallet, Sparkles, GraduationCap, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/profil")({
  component: Profil,
  head: () => ({
    meta: [{ title: "My Profile — Horizons Arena" }],
  }),
});

type Card = {
  to: string;
  title: string;
  description: string;
  Icon: LucideIcon;
};

const CARDS: Card[] = [
  {
    to: "/banca",
    title: "Bank",
    description: "Manage Horizons credits and view transaction history.",
    Icon: Wallet,
  },
  {
    to: "/magazin",
    title: "Shop",
    description: "Spend Horizons credits on titles and cosmetics.",
    Icon: Sparkles,
  },
  {
    to: "/profil",
    title: "Profile",
    description: "Your academic profile and faculty info.",
    Icon: GraduationCap,
  },
];

function Profil() {
  const { profile, session } = useAuth();
  const name =
    profile?.full_name?.trim() ||
    session?.user?.email?.split("@")[0] ||
    "Student";
  const faculty = profile?.faculty
    ? `${profile.faculty.code} — ${profile.faculty.name}`
    : "No faculty assigned";

  return (
    <div className="min-h-screen bg-midnight-deep text-white">
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <header className="border-b border-gold/20 pb-10 mb-12">
          <p className="font-serif text-xs uppercase tracking-[0.35em] text-gold mb-3">
            My Profile
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white">
            Hello, <span className="text-gold">{name}</span>
          </h1>
          <p className="mt-3 font-sans text-base text-white/70">
            <span className="text-white/50">Faculty:</span> {faculty}
          </p>
          {typeof profile?.credits === "number" && (
            <p className="mt-2 font-serif text-sm uppercase tracking-[0.25em] text-gold/90">
              {profile.credits} Credits
            </p>
          )}
        </header>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {CARDS.map(({ to, title, description, Icon }) => (
            <Link
              key={title}
              to={to as never}
              className="group flex flex-col rounded-md border border-gold/20 bg-midnight/60 p-8 transition-all hover:border-gold hover:bg-midnight hover:-translate-y-1"
            >
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-sm border border-gold/40 bg-midnight-deep text-gold transition-colors group-hover:bg-gold group-hover:text-midnight">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="font-serif text-2xl text-white mb-2 group-hover:text-gold transition-colors">
                {title}
              </h3>
              <p className="font-sans text-sm leading-relaxed text-white/65">
                {description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
