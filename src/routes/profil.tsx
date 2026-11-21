import { Button } from "@/components/ui/button";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  User,
  Swords,
  Crown,
  Grid,
  LogOut,
  Check,
  ExternalLink,
  Loader2,
  ShieldCheck,
  GraduationCap,
  Layers,
  Trophy,
  ShoppingBag,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase, parseSectorKey, SECTOR_TOKENS } from "@/lib/supabase";
import { containsProfanity, validateUsernameFormat } from "@/lib/profanity";

export const Route = createFileRoute("/profil")({
  component: ProfilePage,
  head: () => ({
    meta: [
      { title: "My Profile — Horizons Arena" },
      { name: "description", content: "Identitatea, agenția și statutul contului tău Horizons Arena." },
      { property: "og:title", content: "My Profile — Horizons Arena" },
      { property: "og:description", content: "Identitatea, agenția și statutul contului tău Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type TabKey = "settings" | "status" | "subs" | "hub";

const TABS: { key: TabKey; label: string; Icon: typeof User }[] = [
  { key: "settings", label: "Profile Settings", Icon: User },
  { key: "status", label: "Arena Status", Icon: Swords },
  { key: "subs", label: "Subscriptions & Endowments", Icon: Crown },
  { key: "hub", label: "Ecosystem Hub", Icon: Grid },
];

const UNIVERSITY_URL = "https://horizons-university.lovable.app";
const ARENA_URL = "https://horizons-arena.lovable.app";
const TCG_URL = "https://horizons-cardgame.lovable.app";
const SHOP_URL = "https://horizons-shop.lovable.app";

function initials(name: string | null | undefined, email: string | null | undefined) {
  const src = (name || email || "?").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  const letters = parts.length >= 2 ? parts[0][0] + parts[1][0] : src.slice(0, 2);
  return letters.toUpperCase();
}

function ProfilePage() {
  const { session, profile, loading, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("settings");

  useEffect(() => {
    if (!loading && !session?.user) {
      navigate({ to: "/" });
    }
  }, [loading, session, navigate]);

  if (loading || !session?.user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="min-h-screen">
      <section className="section-navy px-6 py-16 md:py-20">
        <div className="mx-auto max-w-7xl">
          <header className="border-b border-border bg-transparent pb-8">
            <p className="font-sans text-xs uppercase tracking-[0.35em] text-primary mb-3">
              Arena Registry
            </p>
            <h1 className="font-serif text-4xl md:text-5xl text-foreground">My Profile</h1>
            <p className="mt-3 font-sans text-base text-muted-foreground max-w-2xl">
              Manage your gladiator identity, agency standing, and arena privileges.
            </p>
          </header>
        </div>
      </section>

      <section className="section-cream px-6 py-16 md:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 md:grid-cols-[250px_1fr]">
          {/* Sidebar */}
          <aside className="dark-surface space-y-1">
            {TABS.map(({ key, label, Icon }) => {
              const isActive = activeTab === key;
              return (
                <Button variant="ghost"
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex w-full items-center gap-3 border-l-2 px-4 py-3 text-left font-sans text-sm uppercase tracking-[0.15em] transition-colors ${
                    isActive
                      ? "border-primary text-primary bg-muted"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:bg-card"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Button>
              );
            })}

            <div className="my-4 border-t border-border" />

            <Button variant="ghost"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
              className="flex w-full items-center gap-3 border-l-2 border-transparent px-4 py-3 text-left font-sans text-sm uppercase tracking-[0.15em] text-primary transition-colors hover:bg-accent-badge"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign Out</span>
            </Button>
          </aside>

          {/* Content */}
          <section>
            {activeTab === "settings" && (
              <ProfileSettings
                session={session}
                profile={profile}
                refreshProfile={refreshProfile}
              />
            )}
            {activeTab === "status" && (
              <ArenaStatus session={session} profile={profile} />
            )}
            {activeTab === "subs" && <Subscriptions />}
            {activeTab === "hub" && <EcosystemHub />}
          </section>
        </div>
      </section>
    </main>
  );
}

/* -------------------- Tab 1: Profile Settings -------------------- */

function ProfileSettings({
  session,
  profile,
  refreshProfile,
}: {
  session: NonNullable<ReturnType<typeof useAuth>["session"]>;
  profile: ReturnType<typeof useAuth>["profile"];
  refreshProfile: ReturnType<typeof useAuth>["refreshProfile"];
}) {
  const email = session.user.email ?? "";
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [saving, setSaving] = useState(false);

  const usernameError = validateUsernameFormat(username.trim().replace(/^@+/, ""));

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
    setUsername(profile?.username ?? "");
  }, [profile?.full_name, profile?.username]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUsername = username.trim().replace(/^@+/, "");

    if (containsProfanity(fullName) || containsProfanity(cleanedUsername)) {
      toast.error("Please choose a more appropriate name.");
      return;
    }

    const formatError = validateUsernameFormat(cleanedUsername);
    if (formatError) {
      toast.error(formatError);
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim() || null,
        username: cleanedUsername || null,
      })
      .eq("user_id", session.user.id);
    setSaving(false);
    if (error) {
      if (error.code === "23505" || /duplicate key|unique constraint/i.test(error.message)) {
        toast.error("This username is already taken. Please choose another one.");
      } else {
        toast.error("Failed to update profile", { description: error.message });
      }
    } else {
      toast.success("Profile updated");
      await refreshProfile();
    }
  };


  const name = fullName || profile?.full_name || email;

  return (
    <div className="rounded-md border border-border bg-card p-8">
      <div className="mb-6">
        <h2 className="font-serif text-2xl text-foreground">Profile Settings</h2>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          Maintain your gladiator name as it appears in the arena.
        </p>
      </div>

      <div className="flex items-center gap-5 border-y border-border py-6 mb-8">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-card text-base font-semibold uppercase tracking-wider text-primary">
          {initials(name, email)}
        </div>
        <div className="min-w-0">
          <p className="font-sans text-xl text-foreground truncate">
            {profile?.full_name || email.split("@")[0]}
          </p>
          <p className="font-sans text-sm text-muted-foreground truncate">{email}</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6 max-w-xl">
        <Field label="Email">
          <input
            type="email"
            value={email}
            disabled
            className="w-full rounded-sm border border-border bg-surface-bar px-4 py-2.5 font-sans text-sm text-muted-foreground cursor-not-allowed"
          />
        </Field>

        <Field label="Display Name">
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-sm border border-border bg-surface-bar px-4 py-2.5 font-sans text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none"
          />
        </Field>

        <Field label="Username / Handle">
          <div className="flex items-stretch">
            <span className="inline-flex items-center rounded-l-sm border border-r-0 border-border bg-surface-bar px-3 font-sans text-sm text-primary">
              @
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.replace(/^@+/, "").toLowerCase())
              }
              placeholder="handle"
              aria-invalid={!!usernameError}
              className={`w-full rounded-r-sm border bg-surface-bar px-4 py-2.5 font-sans text-sm text-foreground placeholder:text-text-tertiary focus:outline-none ${
                usernameError ? "border-border focus:border-border" : "border-border focus:border-primary"
              }`}
            />
          </div>
          {usernameError && (
            <p className="mt-2 font-sans text-xs text-primary">{usernameError}</p>
          )}
        </Field>

        <Button variant="ghost"
          type="submit"
          disabled={saving || !!usernameError}
          className="inline-flex items-center gap-2 rounded-sm bg-primary px-6 py-2.5 font-sans text-sm uppercase tracking-[0.25em] text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block font-sans text-xs uppercase tracking-[0.25em] text-primary mb-2">
        {label}
      </span>
      {children}
    </label>
  );
}

/* -------------------- Tab 2: Arena Status -------------------- */

function ArenaStatus({
  session,
  profile,
}: {
  session: NonNullable<ReturnType<typeof useAuth>["session"]>;
  profile: ReturnType<typeof useAuth>["profile"];
}) {
  const email = session.user.email ?? "";
  const name = profile?.full_name || email.split("@")[0];
  const role = profile?.role ?? "student";
  const sectorKey = parseSectorKey(profile?.agency_sector ?? profile?.agency?.sector);
  const sector = sectorKey ? SECTOR_TOKENS[sectorKey] : null;

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-2xl text-foreground">Arena & Academic Status</h2>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          Your standing within the network and the coliseum.
        </p>
      </div>

      <div className="rounded-md border border-border bg-gradient-to-br from-card to-card backdrop-blur p-8 shadow-primary-glow">
        <div className="flex items-start justify-between border-b border-border pb-5 mb-6">
          <div>
            <p className="font-sans text-[10px] uppercase tracking-[0.35em] text-primary">
              Horizons Registry
            </p>
            <h3 className="font-serif text-2xl text-foreground mt-1">Registry ID Card</h3>
          </div>
          <ShieldCheck className="h-8 w-8 text-primary" />
        </div>

        <dl className="space-y-5">
          <Row label="Gladiator">
            <div className="flex items-baseline gap-3">
              <p className="font-sans text-lg text-foreground">{name}</p>
              {typeof profile?.horizon_id === "number" && (
                <span className="font-sans text-sm tracking-[0.15em] text-muted-foreground">
                  #{profile.horizon_id}
                </span>
              )}
            </div>
            <p className="font-sans text-xs text-muted-foreground">{email}</p>
          </Row>

          <Row label="Role">
            <div className="flex items-center gap-3">
              <span className="font-sans text-base text-foreground capitalize">{role}</span>
              <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-accent-badge px-2 py-0.5 font-sans text-[10px] uppercase tracking-[0.2em] text-primary">
                <Check className="h-3 w-3" /> Approved
              </span>
            </div>
          </Row>

          <Row label="Agenție">
            <div>
              <p className="font-sans text-base text-foreground">
                {profile?.agency_name ?? "Unassigned"}
              </p>
              <p className="font-sans text-xs text-muted-foreground">
                Code: {profile?.agency_code ?? "—"}
              </p>
            </div>
          </Row>

          <Row label="Color Sector">
            {sector ? (
              <div className="flex items-center gap-3">
                <span className={`h-4 w-4 rounded-full ${sector.dotClass}`} />
                <span className={`font-sans text-base ${sector.textClass}`}>
                  {sector.label}
                </span>
              </div>
            ) : (
              <p className="font-sans text-sm text-muted-foreground">—</p>
            )}
          </Row>

          <Row label="Credits">
            <p className="font-sans text-xl text-primary">
              {typeof profile?.credits === "number" ? profile.credits : 0}
            </p>
          </Row>
        </dl>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-4 items-start">
      <dt className="font-sans text-[10px] uppercase tracking-[0.25em] text-primary pt-1">
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

/* -------------------- Tab 3: Subscriptions -------------------- */

function Subscriptions() {
  const tiers = [
    {
      name: "Free Gladiator Plan",
      price: "$0",
      period: "/ month",
      features: ["Arena access", "Basic profile", "Standard support"],
      cta: "Current Plan",
      disabled: true,
      premium: false,
    },
    {
      name: "Silver Spartacus",
      price: "$9",
      period: "/ month",
      features: ["All Free perks", "Silver title", "Priority support", "Custom banner"],
      cta: "Endow This Tier",
      disabled: false,
      premium: false,
    },
    {
      name: "Golden Champion",
      price: "$29",
      period: "/ month",
      features: [
        "All Silver perks",
        "Exclusive gold cosmetics",
        "Early access to events",
        "Champion's laurel badge",
      ],
      cta: "Endow This Tier",
      disabled: false,
      premium: true,
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-2xl text-foreground">Subscriptions & Endowments</h2>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          Patronize the arena and unlock champion privileges.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {tiers.map((t) => (
          <div
            key={t.name}
            className={`rounded-md p-6 flex flex-col ${
              t.premium
                ? "border border-primary bg-gradient-to-b from-primary to-card shadow-primary-glow"
                : "border border-border bg-card"
            }`}
          >
            <h3 className="font-serif text-xl text-foreground">{t.name}</h3>
            <div className="mt-3 mb-5">
              <span className="font-sans text-4xl text-primary">{t.price}</span>
              <span className="font-sans text-xs text-muted-foreground ml-1">{t.period}</span>
            </div>
            <ul className="space-y-2 mb-6 flex-1">
              {t.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2 font-sans text-sm text-muted-foreground"
                >
                  <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <Button variant="ghost"
              disabled={t.disabled}
              onClick={() => !t.disabled && toast("Endowment coming soon")}
              className={`w-full rounded-sm py-2.5 font-sans text-xs uppercase tracking-[0.25em] transition-colors ${
                t.disabled
                  ? "border border-border text-text-tertiary cursor-not-allowed"
                  : t.premium
                    ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                    : "border border-primary text-primary hover:bg-primary hover:text-primary-foreground"
              }`}
            >
              {t.cta}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- Tab 4: Ecosystem Hub -------------------- */

function EcosystemHub() {
  const cards = [
    {
      title: "Horizons University",
      description: "Lectures, courses, and academic life.",
      href: UNIVERSITY_URL,
      Icon: GraduationCap,
    },
    {
      title: "TCG Hub",
      description: "Collect, trade, and battle with cards.",
      href: TCG_URL,
      Icon: Layers,
    },
    {
      title: "Arena",
      description: "Compete, climb the leaderboard.",
      href: ARENA_URL,
      Icon: Trophy,
    },
    {
      title: "Physical Shop",
      description: "Merch, books, and collectibles.",
      href: SHOP_URL,
      Icon: ShoppingBag,
    },
  ];
  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-2xl text-foreground">Ecosystem Hub</h2>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          A single map to every wing of the Horizons network.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {cards.map(({ title, description, href, Icon }) => (
          <a
            key={title}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="group flex items-start gap-4 rounded-md border border-border bg-card p-6 transition-all hover:border-primary hover:bg-card hover:-translate-y-1"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-bar text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-serif text-xl text-foreground group-hover:text-primary transition-colors">
                  {title}
                </h3>
                <span className="inline-flex items-center gap-1 font-sans text-[10px] uppercase tracking-[0.25em] text-primary">
                  Visit <ExternalLink className="h-3 w-3" />
                </span>
              </div>
              <p className="mt-2 font-sans text-sm text-muted-foreground">{description}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
