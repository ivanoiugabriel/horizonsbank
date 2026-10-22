import { Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import {
  Menu,
  ChevronDown,
  User,
  LogOut,
  ShieldCheck,
  Ticket,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";

const UNIVERSITY_URL = "https://horizons-university.lovable.app";
const ARENA_URL = "https://horizons-arena.lovable.app";
const PORTAL_URL = "https://horizons-portal.lovable.app";
const TCG_URL = "https://horizons-cardgame.lovable.app";
const AUTH_SITE_URL = "https://horizons-auth.lovable.app";

const GLOBAL_LINKS = [
  { label: "University", href: UNIVERSITY_URL, external: true, active: false },
  { label: "Arena", href: "/", external: false, active: true },
  { label: "Portal", href: PORTAL_URL, external: true, active: false },
  { label: "Card Game", href: TCG_URL, external: true, active: false },
];

function redirectToAuth() {
  if (typeof window === "undefined") return;
  const currentUrl = encodeURIComponent(window.location.href);
  window.location.href = `${AUTH_SITE_URL}?return_url=${currentUrl}`;
}

const LOCAL_LINKS: { to: string; label: string; exact?: boolean }[] = [
  { to: "/", label: "Home", exact: true },
  { to: "/banca", label: "Bank" },
  { to: "/teste", label: "Tests" },
  { to: "/clasament", label: "Leaderboard" },
  { to: "/cronici", label: "Cronici" },
  { to: "/magazin", label: "Shop" },
  { to: "/purchase-credits", label: "Credits" },
];


const ADMIN_ROLES = new Set(["rector", "decan", "prodecan", "secretar"]);

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50">
      {/* Global bar */}
      <div className="bg-midnight-deep border-b border-gold/20">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-gold/40 bg-midnight text-gold">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-serif text-lg font-semibold tracking-wide text-white">
              Horizons <span className="text-gold">Arena</span>
            </span>

          </a>

          <nav className="hidden items-center gap-1 md:flex">
            {GLOBAL_LINKS.map((l) => (
              <GlobalNavLink key={l.label} {...l} />
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <UserWidget />
            </div>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10 md:hidden"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-full bg-midnight-deep p-0 text-white sm:w-96"
              >
                <SheetTitle className="sr-only">Meniu</SheetTitle>
                <MobileMenu onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      {/* Secondary local bar */}
      <div className="relative bg-midnight-deep border-b border-gold/20">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-center gap-1 px-4">
          {LOCAL_LINKS.map(({ to, label, exact }) => (
            <Link
              key={to}
              to={to as never}
              activeOptions={exact ? { exact: true } : undefined}
              className="font-serif text-sm uppercase tracking-[0.2em] text-white/70 px-4 py-3 transition-colors hover:text-gold [&.active]:text-gold [&.active]:border-b-2 [&.active]:border-gold"
            >
              {label}
            </Link>
          ))}
          
        </div>
      </div>
    </header>
  );
}

function GlobalNavLink({
  href,
  label,
  external,
  active,
}: {
  href: string;
  label: string;
  external: boolean;
  active: boolean;
}) {
  const cls = `relative px-4 py-2 font-serif text-sm uppercase tracking-[0.18em] transition-colors ${
    active
      ? "text-gold after:absolute after:left-1/2 after:bottom-0 after:h-[2px] after:w-8 after:-translate-x-1/2 after:bg-gold"
      : "text-white/70 hover:text-white"
  }`;
  if (external) {
    return (
      <a href={href} className={cls}>
        {label}
      </a>
    );
  }
  return (
    <Link to={href as never} className={cls}>
      {label}
    </Link>
  );
}

function MobileMenu({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-gold/30 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-gold/40 text-gold">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="font-serif text-base font-semibold text-white">
            Horizons <span className="text-gold">Arena</span>
          </span>

        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-2 font-serif text-[10px] uppercase tracking-[0.3em] text-gold/80">
          Network
        </p>
        {GLOBAL_LINKS.map((l) =>
          l.external ? (
            <a
              key={l.label}
              href={l.href}
              onClick={onNavigate}
              className="block rounded-sm px-3 py-2 font-serif text-sm uppercase tracking-[0.18em] text-white/80 hover:bg-white/5 hover:text-gold"
            >
              {l.label}
            </a>
          ) : (
            <Link
              key={l.label}
              to={l.href as never}
              onClick={onNavigate}
              className={`block rounded-sm px-3 py-2 font-serif text-sm uppercase tracking-[0.18em] ${
                l.active ? "text-gold" : "text-white/80 hover:text-gold"
              }`}
            >
              {l.label}
            </Link>
          ),
        )}

        <p className="mt-6 px-3 pb-2 font-serif text-[10px] uppercase tracking-[0.3em] text-gold/80">
          Profile
        </p>
        {LOCAL_LINKS.map(({ to, label, exact }) => (
          <Link
            key={to}
            to={to as never}
            activeOptions={exact ? { exact: true } : undefined}
            onClick={onNavigate}
            className="block rounded-sm px-3 py-2 font-serif text-sm uppercase tracking-[0.18em] text-white/80 hover:bg-white/5 hover:text-gold [&.active]:text-gold"
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="border-t border-gold/20 p-4">
        <MobileAuthAction onNavigate={onNavigate} />
      </div>
    </div>
  );
}

function initials(name: string | null | undefined, email: string | null | undefined) {
  const src = (name || email || "?").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  const letters = parts.length >= 2 ? parts[0][0] + parts[1][0] : src.slice(0, 2);
  return letters.toUpperCase();
}

function firstName(name: string | null | undefined, email: string | null | undefined) {
  if (name && name.trim()) return name.trim().split(/\s+/)[0];
  if (email) return email.split("@")[0];
  return "Account";
}

function AuthPlaceholder({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-sm border border-gold/30 bg-midnight/40 px-3 py-1.5 text-xs font-medium uppercase tracking-widest text-gold/80 ${className}`}
      aria-live="polite"
    >
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
      Authenticating…
    </span>
  );
}

function UserWidget() {
  const { session, profile, signOut, loading, isOptimisticallyLoggingIn } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  if (!session?.user) {
    if (isOptimisticallyLoggingIn || loading) return <AuthPlaceholder />;
    return (
      <button
        onClick={redirectToAuth}
        className="inline-flex rounded-sm border border-gold/40 px-3 py-1.5 text-xs font-medium uppercase tracking-widest text-gold transition-colors hover:bg-gold hover:text-midnight"
      >
        Sign In
      </button>
    );
  }

  const email = session.user.email ?? "";
  const isStaff = !!profile?.role && ADMIN_ROLES.has(profile.role.toLowerCase());
  const name = profile?.full_name ?? null;
  const inits = initials(name, email);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="group flex items-center gap-2 rounded-sm border border-gold/30 bg-midnight/40 px-2 py-1.5 pr-3 transition-colors hover:border-gold/60"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gold/50 bg-midnight text-[10px] font-semibold uppercase tracking-wider text-gold">
          {inits}
        </span>
        <span className="font-serif text-xs uppercase tracking-[0.18em] text-white/90 group-hover:text-gold">
          {firstName(name, email)}
        </span>
        <ChevronDown
          className={`h-3 w-3 text-gold/70 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 origin-top-right overflow-hidden rounded-sm border border-gold/30 bg-midnight-deep/95 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-col items-center border-b border-gold/15 px-6 py-6 text-center">
            <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-gold/50 bg-midnight text-sm font-semibold uppercase tracking-wider text-gold">
              {inits}
            </span>
            <p className="font-serif text-base text-white">{name || firstName(name, email)}</p>
            <p className="mt-0.5 text-xs text-white/50">{email}</p>
            {typeof profile?.credits === "number" && (
              <p className="mt-2 font-serif text-xs uppercase tracking-[0.2em] text-gold">
                {profile.credits} credite
              </p>
            )}
          </div>
          <div className="py-2">
            <Link
              to="/profil"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-5 py-2.5 font-serif text-sm tracking-wide text-white/85 transition-colors hover:bg-white/5 hover:text-gold"
            >
              <User className="h-4 w-4" />
              My Profile
            </Link>
            <Link
              to="/tickets"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-5 py-2.5 font-serif text-sm tracking-wide text-white/85 transition-colors hover:bg-white/5 hover:text-gold"
            >
              <Ticket className="h-4 w-4" />
              Tichete
            </Link>
            {isStaff && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-5 py-2.5 font-serif text-sm tracking-wide text-gold transition-colors hover:bg-gold/10"
              >
                <ShieldCheck className="h-4 w-4" />
                Dashboard
              </Link>
            )}
            <div className="my-1 h-px bg-gold/15" />
            <button
              onClick={async () => {
                setOpen(false);
                await signOut();
              }}
              className="flex w-full items-center gap-3 px-5 py-2.5 text-left font-serif text-sm tracking-wide text-[#e57373] transition-colors hover:bg-[#e57373]/10 hover:text-[#ff8a8a]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MobileAuthAction({ onNavigate }: { onNavigate: () => void }) {
  const { session, profile, signOut, loading, isOptimisticallyLoggingIn } = useAuth();
  if (!session?.user) {
    if (isOptimisticallyLoggingIn || loading) {
      return (
        <div className="flex w-full items-center justify-center rounded-sm border border-gold/30 py-2">
          <AuthPlaceholder className="border-0 bg-transparent" />
        </div>
      );
    }
    return (
      <button
        onClick={() => {
          onNavigate();
          redirectToAuth();
        }}
        className="block w-full rounded-sm border border-gold/50 py-2 text-center font-serif text-sm uppercase tracking-[0.2em] text-gold hover:bg-gold hover:text-midnight"
      >
        Sign In
      </button>
    );
  }
  const email = session.user.email ?? "";
  const name = profile?.full_name ?? null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-sm border border-gold/20 bg-midnight/40 px-3 py-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 bg-midnight text-[11px] font-semibold uppercase text-gold">
          {initials(name, email)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-serif text-sm text-white">{name || firstName(name, email)}</p>
          <p className="truncate text-[11px] text-white/50">{email}</p>
        </div>
      </div>
      <button
        onClick={async () => {
          onNavigate();
          await signOut();
        }}
        className="block w-full rounded-sm border border-[#e57373]/50 py-2 text-center font-serif text-sm uppercase tracking-[0.2em] text-[#e57373] hover:bg-[#e57373]/10"
      >
        Sign Out
      </button>
    </div>
  );
}

