import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Privacy Policy — Horizons Arena" },
      { name: "description", content: "Privacy policy for Horizons Arena." },
      { property: "og:title", content: "Privacy Policy — Horizons Arena" },
      { property: "og:description", content: "Privacy policy for Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-6 py-20">
        <h1 className="font-serif text-4xl md:text-5xl text-foreground mb-6">Privacy Policy</h1>
        <p className="font-sans text-muted-foreground text-sm mb-10">Last updated: June 2026</p>
        <div className="space-y-6 font-sans text-base leading-relaxed text-muted-foreground">
          <p>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
            incididunt ut labore et dolore magna aliqua.
          </p>
          <h2 className="font-serif text-2xl text-primary pt-4">1. Information We Collect</h2>
          <p>
            Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip
            ex ea commodo consequat.
          </p>
          <h2 className="font-serif text-2xl text-primary pt-4">2. How We Use Information</h2>
          <p>
            Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu
            fugiat nulla pariatur.
          </p>
          <h2 className="font-serif text-2xl text-primary pt-4">3. Contact</h2>
          <p>
            Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt
            mollit anim id est laborum.
          </p>
        </div>
      </div>
    </div>
  );
}
