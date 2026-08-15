import { useEffect, useState, type ReactNode } from "react";
import { Lock, AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { BannedScreen } from "@/components/BannedScreen";

const PLATFORM_NAME = "arena";

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const { profile, loading, isOptimisticallyLoggingIn } = useAuth();
  const [isMaintenance, setIsMaintenance] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("platform_settings")
      .select("is_maintenance")
      .eq("platform_name", PLATFORM_NAME)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Failed to fetch maintenance status:", error);
          setIsMaintenance(false);
          return;
        }
        setIsMaintenance(Boolean(data?.is_maintenance));
      });
    return () => {
      active = false;
    };
  }, []);

  const stillLoading = isMaintenance === null || loading || isOptimisticallyLoggingIn;
  if (stillLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#001B3D] text-gold/70 font-serif uppercase tracking-[0.3em] text-xs">
        Loading…
      </div>
    );
  }

  const isAdmin = profile?.role === "admin";

  if (profile?.is_banned) return <BannedScreen />;

  if (isMaintenance && !isAdmin) return <MaintenancePage />;

  if (isMaintenance && isAdmin) {
    return (
      <>
        <div className="sticky top-0 z-[100] flex items-center justify-center gap-2 bg-gold/95 px-4 py-2 text-center text-xs font-semibold uppercase tracking-[0.2em] text-midnight shadow-md">
          <AlertTriangle className="h-4 w-4" />
          Warning: Public Maintenance Mode is ACTIVE
        </div>
        {children}
      </>
    );
  }

  return <>{children}</>;
}

function MaintenancePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#001B3D] px-6 text-center text-white">
      <div className="flex h-24 w-24 items-center justify-center rounded-full border border-gold/40 bg-midnight/60 text-gold shadow-[0_0_60px_-10px_rgba(198,163,87,0.5)]">
        <Lock className="h-12 w-12" />
      </div>
      <p className="mt-8 font-serif text-[10px] uppercase tracking-[0.4em] text-gold">
        Horizons Arena
      </p>
      <h1 className="mt-4 font-serif text-4xl md:text-6xl tracking-tight">
        System Upgrade in Progress
      </h1>
      <p className="mt-6 max-w-xl text-base text-white/65">
        The Horizons Arena is currently undergoing scheduled improvements to enhance your experience.
        We will return shortly.
      </p>
    </div>
  );
}
