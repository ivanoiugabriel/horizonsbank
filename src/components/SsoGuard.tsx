import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import {
  clearLocalSession, getSessionStartedAt, hasSsoCallbackParams,
  isSessionExpired, markSessionStartIfMissing, redirectToPortal,
} from "@/lib/ssoSession";

/** Only these routes require identity; everything else is publicly browsable. */
const PROTECTED_PREFIXES = ["/banca", "/bank", "/admin", "/profil", "/tickets", "/settings", "/billing"];
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export function SsoGuard({ children }: { children: ReactNode }) {
  const { session, loading, isOptimisticallyLoggingIn, signOut } = useAuth();
  const { pathname } = useLocation();
  const isPublic = !isProtectedPath(pathname);
  const redirecting = useRef(false);
  const pending = loading || isOptimisticallyLoggingIn;

  useEffect(() => {
    if (pending) return;
    const goToSignIn = () => {
      if (redirecting.current) return;
      redirecting.current = true;
      clearLocalSession();
      redirectToPortal(true);
    };
    if (!session) {
      if (!isPublic && !hasSsoCallbackParams()) goToSignIn();
      return;
    }
    markSessionStartIfMissing();
    const check = () => {
      if (!isSessionExpired(getSessionStartedAt(), Date.now()) || redirecting.current) return;
      redirecting.current = true;
      void signOut();
    };
    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [pending, session, isPublic, signOut]);

  if (isPublic && !(hasSsoCallbackParams() && pending)) return <>{children}</>;
  if (pending || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }
  return <>{children}</>;
}
