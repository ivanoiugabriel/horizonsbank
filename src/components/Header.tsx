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
  { to: "/magazin", label: "Shop" },
  { to: "/purchase-credits", label: "Credits" },
];


const ADMIN_ROLES = new Set(["rector", "decan", "prodecan", "secretar"]);

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50">
      {/* Global bar */}
      <div className="bg-surface-bar border-b border-border">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-border bg-card text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-sans text-lg font-semibold tracking-wide text-foreground">
              Horizons <span className="text-primary">Arena</span>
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
                  className="text-foreground hover:bg-card md:hidden"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-full bg-surface-bar p-0 text-foreground sm:w-96"
              >
                <SheetTitle className="sr-only">Meniu</SheetTitle>
                <MobileMenu onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      {/* Secondary local bar */}
      <div className="relative bg-surface-bar border-b border-border">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-start gap-1 overflow-x-auto px-4 md:justify-center">
          {LOCAL_LINKS.map(({ to, label, exact }) => (
            <Link
              key={to}
              to={to as never}
              activeOptions={exact ? { exact: true } : undefined}
              className="whitespace-nowrap font-sans text-sm uppercase tracking-[0.2em] text-muted-foreground px-4 py-3 transition-colors hover:text-primary [&.active]:text-primary [&.active]:border-b-2 [&.active]:border-primary"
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
  const cls = `relative px-4 py-2 whitespace-nowrap font-sans text-sm uppercase tracking-[0.18em] transition-colors ${
    active
      ? "text-primary after:absolute after:left-1/2 after:bottom-0 after:h-[2px] after:w-8 after:-translate-x-1/2 after:bg-primary"
      : "text-muted-foreground hover:text-foreground"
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
      <div className="border-b border-border px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-border text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="font-sans text-base font-semibold text-foreground">
            Horizons <span className="text-primary">Arena</span>
          </span>

        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-2 font-sans text-[10px] uppercase tracking-[0.3em] text-primary">
          Network
        </p>
        {GLOBAL_LINKS.map((l) =>
          l.external ? (
            <a
              key={l.label}
              href={l.href}
              onClick={onNavigate}
              className="block rounded-sm px-3 py-2 whitespace-nowrap font-sans text-sm uppercase tracking-[0.18em] text-muted-foreground hover:bg-card hover:text-primary"
            >
              {l.label}
            </a>
          ) : (
            <Link
              key={l.label}
              to={l.href as never}
              onClick={onNavigate}
              className={`block rounded-sm px-3 py-2 whitespace-nowrap font-sans text-sm uppercase tracking-[0.18em] ${
                l.active ? "text-primary" : "text-muted-foreground hover:text-primary"
              }`}
            >
              {l.label}
            </Link>
          ),
        )}

        <p className="mt-6 px-3 pb-2 font-sans text-[10px] uppercase tracking-[0.3em] text-primary">
          Profile
        </p>
        {LOCAL_LINKS.map(({ to, label, exact }) => (
          <Link
            key={to}
            to={to as never}
            activeOptions={exact ? { exact: true } : undefined}
            onClick={onNavigate}
            className="block rounded-sm px-3 py-2 whitespace-nowrap font-sans text-sm uppercase tracking-[0.18em] text-muted-foreground hover:bg-card hover:text-primary [&.active]:text-primary"
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="border-t border-border p-4">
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
      className={`inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-1.5 text-xs font-medium uppercase tracking-widest text-primary ${className}`}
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
      <Button variant="ghost"
        onClick={redirectToAuth}
        className="inline-flex rounded-sm border border-border px-3 py-1.5 text-xs font-medium uppercase tracking-widest text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        Sign In
      </Button>
    );
  }

  const email = session.user.email ?? "";
  const isStaff = !!profile?.role && ADMIN_ROLES.has(profile.role.toLowerCase());
  const name = profile?.full_name ?? null;
  const inits = initials(name, email);

  return (
    <div ref={ref} className="relative">
      <Button variant="ghost"
        onClick={() => setOpen((v) => !v)}
        className="group flex items-center gap-2 rounded-sm border border-border bg-card px-2 py-1.5 pr-3 transition-colors hover:border-border"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-[10px] font-semibold uppercase tracking-wider text-primary">
          {inits}
        </span>
        <span className="font-sans text-xs uppercase tracking-[0.18em] text-muted-foreground group-hover:text-primary">
          {firstName(name, email)}
        </span>
        <ChevronDown
          className={`h-3 w-3 text-primary transition-transform ${open ? "rotate-180" : ""}`}
        />
      </Button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 origin-top-right overflow-hidden rounded-sm border border-border bg-surface-bar shadow-2xl backdrop-blur-xl">
          <div className="flex flex-col items-center border-b border-border px-6 py-6 text-center">
            <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-card text-sm font-semibold uppercase tracking-wider text-primary">
              {inits}
            </span>
            <p className="font-sans text-base text-foreground">{name || firstName(name, email)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{email}</p>
            {typeof profile?.credits === "number" && (
              <p className="mt-2 font-sans text-xs uppercase tracking-[0.2em] text-primary">
                {profile.credits} credite
              </p>
            )}
          </div>
          <div className="py-2">
            <Link
              to="/profil"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-5 py-2.5 font-sans text-sm tracking-wide text-muted-foreground transition-colors hover:bg-card hover:text-primary"
            >
              <User className="h-4 w-4" />
              My Profile
            </Link>
            <Link
              to="/tickets"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-5 py-2.5 font-sans text-sm tracking-wide text-muted-foreground transition-colors hover:bg-card hover:text-primary"
            >
              <Ticket className="h-4 w-4" />
              Tichete
            </Link>
            {isStaff && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-5 py-2.5 font-sans text-sm tracking-wide text-primary transition-colors hover:bg-muted"
              >
                <ShieldCheck className="h-4 w-4" />
                Dashboard
              </Link>
            )}
            <div className="my-1 h-px bg-muted" />
            <Button variant="ghost"
              onClick={async () => {
                setOpen(false);
                await signOut();
              }}
              className="flex w-full items-center gap-3 px-5 py-2.5 text-left font-sans text-sm tracking-wide text-primary transition-colors hover:bg-accent-badge hover:text-primary"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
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
        <div className="flex w-full items-center justify-center rounded-sm border border-border py-2">
          <AuthPlaceholder className="border-0 bg-transparent" />
        </div>
      );
    }
    return (
      <Button variant="ghost"
        onClick={() => {
          onNavigate();
          redirectToAuth();
        }}
        className="block w-full rounded-sm border border-border py-2 text-center whitespace-nowrap font-sans text-sm uppercase tracking-[0.2em] text-primary hover:bg-primary hover:text-primary-foreground"
      >
        Sign In
      </Button>
    );
  }
  const email = session.user.email ?? "";
  const name = profile?.full_name ?? null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-sm border border-border bg-card px-3 py-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-[11px] font-semibold uppercase text-primary">
          {initials(name, email)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-sans text-sm text-foreground">{name || firstName(name, email)}</p>
          <p className="truncate text-[11px] text-muted-foreground">{email}</p>
        </div>
      </div>
      <Button variant="ghost"
        onClick={async () => {
          onNavigate();
          await signOut();
        }}
        className="block w-full rounded-sm border border-border py-2 text-center whitespace-nowrap font-sans text-sm uppercase tracking-[0.2em] text-primary hover:bg-accent-badge"
      >
        Sign Out
      </Button>
    </div>
  );
}

