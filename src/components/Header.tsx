import { Link } from "@tanstack/react-router";
import {
  Menu,
  User,
  LogOut,
  Home,
  Wallet,
  GraduationCap,
  Trophy,
  CreditCard,
  LayoutDashboard,
  Settings,
  Receipt,
  Sparkles,
  ShoppingBag,
  Gamepad2,
  Building2,
  UserCircle,
} from "lucide-react";
import { useState, type ComponentType } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

const UNIVERSITATE_URL = "https://academic-horizons.lovable.app";
const CARD_GAME_URL = "https://tcg-horizons.lovable.app";
const MERCH_URL = "https://merch-horizons.lovable.app";

type LocalLink = {
  to: "/" | "/banca" | "/teste" | "/clasament" | "/purchase-credits" | "/magazin" | "/admin";
  label: string;
  icon: ComponentType<{ className?: string }>;
  exact?: boolean;
  adminOnly?: boolean;
};

const LOCAL_LINKS: LocalLink[] = [
  { to: "/", label: "Home", icon: Home, exact: true },
  { to: "/banca", label: "Bancă", icon: Wallet },
  { to: "/teste", label: "Teste", icon: GraduationCap },
  { to: "/clasament", label: "Clasament", icon: Trophy },
  { to: "/purchase-credits", label: "Purchase Credits", icon: CreditCard },
  { to: "/magazin", label: "Magazin", icon: ShoppingBag },
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
];

export function Header() {
  const { session, profile, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = profile?.role === "admin";

  const localLinks = LOCAL_LINKS.filter((l) => !l.adminOnly || isAdmin);

  return (
    <header className="sticky top-0 z-50">
      {/* ========== TOP BAR (Global Ecosystem) ========== */}
      <div className="border-b border-[hsl(var(--mh-gold))]/20 bg-[hsl(var(--mh-primary))] text-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-[hsl(var(--mh-gold))] to-[hsl(var(--mh-gold-light))] text-[hsl(var(--mh-primary))]">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-bold tracking-tight">Horizons</span>
          </Link>

          {/* Center: Ecosystem Nav (desktop) */}
          <nav className="hidden items-center gap-1 md:flex">
            <a
              href={UNIVERSITATE_URL}
              className="rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              Universitate
            </a>
            <span className="rounded-md px-3 py-2 text-sm font-semibold text-[hsl(var(--mh-gold))]">
              Profile
            </span>
            <a
              href={CARD_GAME_URL}
              className="rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              Card Game
            </a>
            <a
              href={MERCH_URL}
              className="rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              Magazin
            </a>
          </nav>

          {/* Right: User dropdown OR mobile menu */}
          <div className="flex items-center gap-2">
            {/* Desktop user dropdown */}
            {session && (
              <div className="hidden md:block">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-white hover:bg-white/10 hover:text-white"
                    >
                      <User className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60">
                    <DropdownMenuLabel className="flex flex-col">
                      <span className="text-xs text-muted-foreground">Sold</span>
                      <span className="text-lg font-bold text-[hsl(var(--mh-gold))]">
                        {profile?.credits ?? 0} credite
                      </span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to="/profil">
                        <UserCircle className="mr-2 h-4 w-4" /> Profilul Meu
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/billing">
                        <Receipt className="mr-2 h-4 w-4" /> Facturare & Plăți
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/settings">
                        <Settings className="mr-2 h-4 w-4" /> Setări
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={signOut}>
                      <LogOut className="mr-2 h-4 w-4" /> Deconectare
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}

            {/* Mobile hamburger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10 hover:text-white md:hidden"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 overflow-y-auto p-0">
                <SheetTitle className="sr-only">Meniu</SheetTitle>
                <MobileMenu
                  isAdmin={isAdmin}
                  credits={profile?.credits ?? 0}
                  authed={!!session}
                  onClose={() => setMobileOpen(false)}
                  onSignOut={signOut}
                />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      {/* ========== SECONDARY BAR (Local Site Features) — DESKTOP ONLY ========== */}
      <div className="hidden border-b border-[hsl(var(--mh-gold))]/20 bg-[hsl(var(--mh-primary))] md:block">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-center gap-1 px-4">
          {localLinks.map((l) => {
            const Icon = l.icon;
            return (
              <Link
                key={l.to}
                to={l.to}
                activeOptions={l.exact ? { exact: true } : undefined}
                className="group relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-white/70 transition-colors hover:text-white [&.active]:text-[hsl(var(--mh-gold))]"
              >
                <Icon className="h-4 w-4" />
                {l.label}
                <span className="pointer-events-none absolute bottom-0 left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-t-sm bg-[hsl(var(--mh-gold))] opacity-0 transition-opacity group-[.active]:opacity-100" />
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}

function MobileMenu({
  isAdmin,
  credits,
  authed,
  onClose,
  onSignOut,
}: {
  isAdmin: boolean;
  credits: number;
  authed: boolean;
  onClose: () => void;
  onSignOut: () => void;
}) {
  const localLinks = LOCAL_LINKS.filter((l) => !l.adminOnly || isAdmin);

  return (
    <div className="flex h-full flex-col bg-[hsl(var(--mh-primary))] text-white">
      <div className="border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-[hsl(var(--mh-gold))] to-[hsl(var(--mh-gold-light))] text-[hsl(var(--mh-primary))]">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-bold">Horizons</span>
        </div>
      </div>

      {/* Section 1: Universe */}
      <Section title="Universe">
        <ExternalRow href={UNIVERSITATE_URL} icon={Building2} label="Universitate" />
        <InternalRow to="/" icon={UserCircle} label="Profile" exact onClose={onClose} active />
        <ExternalRow href={CARD_GAME_URL} icon={Gamepad2} label="Card Game" />
        <InternalRow to="/magazin" icon={ShoppingBag} label="Magazin" onClose={onClose} />
      </Section>

      {/* Section 2: Site Navigation */}
      <Section title="Navigație Site">
        {localLinks.map((l) => (
          <InternalRow
            key={l.to}
            to={l.to}
            icon={l.icon}
            label={l.label}
            exact={l.exact}
            onClose={onClose}
          />
        ))}
      </Section>

      {/* Section 3: My Account */}
      {authed && (
        <Section title="Contul Meu">
          <div className="flex items-center justify-between px-5 py-3 text-sm">
            <span className="text-white/70">Sold credite</span>
            <span className="font-bold text-[hsl(var(--mh-gold))]">{credits}</span>
          </div>
          <InternalRow to="/profil" icon={UserCircle} label="Profilul Meu" onClose={onClose} />
          <InternalRow to="/billing" icon={Receipt} label="Facturare" onClose={onClose} />
          <InternalRow to="/settings" icon={Settings} label="Setări" onClose={onClose} />
          <button
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm text-white/80 transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Deconectare
          </button>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/10 py-2">
      <div className="px-5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--mh-gold))]/80">
        {title}
      </div>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}

function InternalRow({
  to,
  icon: Icon,
  label,
  exact,
  onClose,
  active,
}: {
  to: LocalLink["to"] | "/magazin" | "/profil" | "/billing" | "/settings";
  icon: ComponentType<{ className?: string }>;
  label: string;
  exact?: boolean;
  onClose: () => void;
  active?: boolean;
}) {
  return (
    <Link
      to={to}
      activeOptions={exact ? { exact: true } : undefined}
      onClick={onClose}
      className={`flex items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-white/5 hover:text-white [&.active]:bg-white/5 [&.active]:text-[hsl(var(--mh-gold))] [&.active]:border-l-2 [&.active]:border-[hsl(var(--mh-gold))] ${
        active ? "text-[hsl(var(--mh-gold))]" : "text-white/80"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}

function ExternalRow({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <a
      href={href}
      className="flex items-center gap-3 px-5 py-3 text-sm text-white/80 transition-colors hover:bg-white/5 hover:text-white"
    >
      <Icon className="h-4 w-4" />
      {label}
    </a>
  );
}
