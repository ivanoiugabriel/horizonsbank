import { Link } from "@tanstack/react-router";
import { Sparkles, Facebook, Instagram, Youtube } from "lucide-react";

const UNIVERSITY_URL = "https://horizons-university.lovable.app";
const PORTAL_URL = "https://horizons-portal.lovable.app";
const TCG_URL = "https://horizons-cardgame.lovable.app";

const ECOSYSTEM = [
  { label: "University", href: UNIVERSITY_URL, external: true },
  { label: "Arena", href: "/", external: false },
  { label: "Portal", href: PORTAL_URL, external: true },
  { label: "Card Game", href: TCG_URL, external: true },
];

const NAVIGATION: { to: string; label: string }[] = [
  { to: "/", label: "Home" },
  { to: "/banca", label: "Bank" },
  { to: "/teste", label: "Tests" },
  { to: "/clasament", label: "Leaderboard" },
  { to: "/magazin", label: "Shop" },
];

const LEGAL: { to: string; label: string }[] = [
  { to: "/terms", label: "Terms & Conditions" },
  { to: "/privacy", label: "Privacy Policy" },
];


function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16.6 5.82a4.28 4.28 0 0 1-3.77-2.04V14.9a3.6 3.6 0 1 1-3.6-3.6c.2 0 .4.02.6.05v-2.5a6.1 6.1 0 1 0 5.5 6.06V9.1a6.74 6.74 0 0 0 4.02 1.32V7.9a4.28 4.28 0 0 1-2.75-2.08z" />
    </svg>
  );
}

const SOCIALS: { label: string; Icon: (p: { className?: string }) => React.ReactElement }[] = [
  { label: "Facebook", Icon: ({ className }) => <Facebook className={className} /> },
  { label: "Instagram", Icon: ({ className }) => <Instagram className={className} /> },
  { label: "TikTok", Icon: ({ className }) => <TikTokIcon className={className} /> },
  { label: "YouTube", Icon: ({ className }) => <Youtube className={className} /> },
];

const linkCls = "font-sans text-sm text-muted-foreground transition-colors hover:text-primary";
const headerCls = "mb-5 font-sans text-xs uppercase tracking-[0.3em] text-primary";

export function Footer() {
  return (
    <footer className="bg-surface-bar text-foreground border-t border-border">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-border bg-card text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="font-sans text-lg font-semibold tracking-wide">
                Horizons <span className="text-primary">Arena</span>
              </span>
            </div>
            <p className="mb-6 max-w-xs font-sans text-sm leading-relaxed text-muted-foreground">
              The competitive arena of the Horizons ecosystem. Manage credits, take tests, and climb the leaderboard — all in one place.
            </p>
            <div className="flex items-center gap-3">
              {SOCIALS.map(({ label, Icon }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-sm border border-border text-muted-foreground transition-colors hover:border-primary hover:bg-muted hover:text-primary"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className={headerCls}>Ecosystem</h4>
            <ul className="space-y-3">
              {ECOSYSTEM.map((l) => (
                <li key={l.label}>
                  {l.external ? (
                    <a href={l.href} className={linkCls} target="_blank" rel="noreferrer">
                      {l.label}
                    </a>
                  ) : (
                    <Link to={l.href as never} className={linkCls}>
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={headerCls}>Navigation</h4>
            <ul className="space-y-3">
              {NAVIGATION.map((l, i) => (
                <li key={`${l.label}-${i}`}>
                  <Link to={l.to as never} className={linkCls}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={headerCls}>Legal</h4>
            <ul className="space-y-3">
              {LEGAL.map((l, i) => (
                <li key={i}>
                  <Link to={l.to as never} className={linkCls}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 border-t border-border pt-6">
          <p className="text-center font-sans text-xs tracking-wide text-muted-foreground">
            © 2026 Horizons Arena. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
