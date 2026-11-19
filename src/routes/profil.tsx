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
      <div className="min-h-screen bg-midnight-deep flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-midnight-deep text-white">
      <div className="mx-auto max-w-7xl px-6 py-12 md:py-16">
        {/* Header */}
        <header className="border-b border-gold/20 pb-8 mb-10">
          <p className="font-serif text-xs uppercase tracking-[0.35em] text-gold mb-3">
            Arena Registry
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-white">My Profile</h1>
          <p className="mt-3 font-sans text-base text-white/65 max-w-2xl">
            Manage your gladiator identity, agency standing, and arena privileges.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] gap-10">
          {/* Sidebar */}
          <aside className="space-y-1">
            {TABS.map(({ key, label, Icon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex w-full items-center gap-3 border-l-2 px-4 py-3 text-left font-serif text-sm uppercase tracking-[0.15em] transition-colors ${
                    isActive
                      ? "border-gold text-gold bg-gold/5"
                      : "border-transparent text-white/65 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}

            <div className="my-4 border-t border-gold/15" />

            <button
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
              className="flex w-full items-center gap-3 border-l-2 border-transparent px-4 py-3 text-left font-serif text-sm uppercase tracking-[0.15em] text-[#e57373] transition-colors hover:bg-[#e57373]/10"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign Out</span>
            </button>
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
      </div>
    </div>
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
    <div className="rounded-md border border-gold/20 bg-midnight/40 p-8">
      <div className="mb-6">
        <h2 className="font-serif text-2xl text-white">Profile Settings</h2>
        <p className="mt-1 font-sans text-sm text-white/60">
          Maintain your gladiator name as it appears in the arena.
        </p>
      </div>

      <div className="flex items-center gap-5 border-y border-gold/15 py-6 mb-8">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/50 bg-midnight text-base font-semibold uppercase tracking-wider text-gold">
          {initials(name, email)}
        </div>
        <div className="min-w-0">
          <p className="font-serif text-xl text-white truncate">
            {profile?.full_name || email.split("@")[0]}
          </p>
          <p className="font-sans text-sm text-white/55 truncate">{email}</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6 max-w-xl">
        <Field label="Email">
          <input
            type="email"
            value={email}
            disabled
            className="w-full rounded-sm border border-white/10 bg-midnight-deep/60 px-4 py-2.5 font-sans text-sm text-white/50 cursor-not-allowed"
          />
        </Field>

        <Field label="Display Name">
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-sm border border-gold/20 bg-midnight-deep/60 px-4 py-2.5 font-sans text-sm text-white placeholder:text-white/30 focus:border-gold focus:outline-none"
          />
        </Field>

        <Field label="Username / Handle">
          <div className="flex items-stretch">
            <span className="inline-flex items-center rounded-l-sm border border-r-0 border-gold/20 bg-midnight-deep/80 px-3 font-serif text-sm text-gold">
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
              className={`w-full rounded-r-sm border bg-midnight-deep/60 px-4 py-2.5 font-sans text-sm text-white placeholder:text-white/30 focus:outline-none ${
                usernameError ? "border-[#e57373] focus:border-[#e57373]" : "border-gold/20 focus:border-gold"
              }`}
            />
          </div>
          {usernameError && (
            <p className="mt-2 font-sans text-xs text-[#e57373]">{usernameError}</p>
          )}
        </Field>

        <button
          type="submit"
          disabled={saving || !!usernameError}
          className="inline-flex items-center gap-2 rounded-sm bg-gold px-6 py-2.5 font-serif text-sm uppercase tracking-[0.25em] text-midnight-deep transition-colors hover:bg-gold-light disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Changes
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block font-serif text-xs uppercase tracking-[0.25em] text-gold/80 mb-2">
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
        <h2 className="font-serif text-2xl text-white">Arena & Academic Status</h2>
        <p className="mt-1 font-sans text-sm text-white/60">
          Your standing within the network and the coliseum.
        </p>
      </div>

      <div className="rounded-md border border-gold/30 bg-gradient-to-br from-midnight/70 to-midnight-deep/70 backdrop-blur p-8 shadow-[0_0_40px_-15px_rgba(198,163,87,0.4)]">
        <div className="flex items-start justify-between border-b border-gold/20 pb-5 mb-6">
          <div>
            <p className="font-serif text-[10px] uppercase tracking-[0.35em] text-gold/80">
              Horizons Registry
            </p>
            <h3 className="font-serif text-2xl text-white mt-1">Registry ID Card</h3>
          </div>
          <ShieldCheck className="h-8 w-8 text-gold" />
        </div>

        <dl className="space-y-5">
          <Row label="Gladiator">
            <div className="flex items-baseline gap-3">
              <p className="font-serif text-lg text-white">{name}</p>
              {typeof profile?.horizon_id === "number" && (
                <span className="font-serif text-sm tracking-[0.15em] text-white/60">
                  #{profile.horizon_id}
                </span>
              )}
            </div>
            <p className="font-sans text-xs text-white/55">{email}</p>
          </Row>

          <Row label="Role">
            <div className="flex items-center gap-3">
              <span className="font-serif text-base text-white capitalize">{role}</span>
              <span className="inline-flex items-center gap-1 rounded-sm border border-green-500/40 bg-green-500/10 px-2 py-0.5 font-serif text-[10px] uppercase tracking-[0.2em] text-green-400">
                <Check className="h-3 w-3" /> Approved
              </span>
            </div>
          </Row>

          <Row label="Agenție">
            <div>
              <p className="font-serif text-base text-white">
                {profile?.agency_name ?? "Unassigned"}
              </p>
              <p className="font-sans text-xs text-white/55">
                Code: {profile?.agency_code ?? "—"}
              </p>
            </div>
          </Row>

          <Row label="Color Sector">
            {sector ? (
              <div className="flex items-center gap-3">
                <span className={`h-4 w-4 rounded-full ${sector.dotClass}`} />
                <span className={`font-serif text-base ${sector.textClass}`}>
                  {sector.label}
                </span>
              </div>
            ) : (
              <p className="font-sans text-sm text-white/50">—</p>
            )}
          </Row>

          <Row label="Credits">
            <p className="font-serif text-xl text-gold">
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
      <dt className="font-serif text-[10px] uppercase tracking-[0.25em] text-gold/70 pt-1">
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
        <h2 className="font-serif text-2xl text-white">Subscriptions & Endowments</h2>
        <p className="mt-1 font-sans text-sm text-white/60">
          Patronize the arena and unlock champion privileges.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {tiers.map((t) => (
          <div
            key={t.name}
            className={`rounded-md p-6 flex flex-col ${
              t.premium
                ? "border border-gold bg-gradient-to-b from-gold/10 to-midnight shadow-[0_0_30px_-5px_rgba(198,163,87,0.5)]"
                : "border border-gold/20 bg-midnight/40"
            }`}
          >
            <h3 className="font-serif text-xl text-white">{t.name}</h3>
            <div className="mt-3 mb-5">
              <span className="font-serif text-4xl text-gold">{t.price}</span>
              <span className="font-sans text-xs text-white/55 ml-1">{t.period}</span>
            </div>
            <ul className="space-y-2 mb-6 flex-1">
              {t.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2 font-sans text-sm text-white/75"
                >
                  <Check className="h-4 w-4 text-gold mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <button
              disabled={t.disabled}
              onClick={() => !t.disabled && toast("Endowment coming soon")}
              className={`w-full rounded-sm py-2.5 font-serif text-xs uppercase tracking-[0.25em] transition-colors ${
                t.disabled
                  ? "border border-white/15 text-white/40 cursor-not-allowed"
                  : t.premium
                    ? "bg-gold text-midnight-deep hover:bg-gold-light"
                    : "border border-gold text-gold hover:bg-gold hover:text-midnight-deep"
              }`}
            >
              {t.cta}
            </button>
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
        <h2 className="font-serif text-2xl text-white">Ecosystem Hub</h2>
        <p className="mt-1 font-sans text-sm text-white/60">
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
            className="group flex items-start gap-4 rounded-md border border-gold/20 bg-midnight/40 p-6 transition-all hover:border-gold hover:bg-midnight hover:-translate-y-1"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-gold/30 bg-midnight-deep/60 text-gold">
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-serif text-xl text-white group-hover:text-gold transition-colors">
                  {title}
                </h3>
                <span className="inline-flex items-center gap-1 font-serif text-[10px] uppercase tracking-[0.25em] text-gold">
                  Visit <ExternalLink className="h-3 w-3" />
                </span>
              </div>
              <p className="mt-2 font-sans text-sm text-white/65">{description}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
