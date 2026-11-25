import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import {
  clearLocalSession, getSessionStartedAt, hasSsoCallbackParams,
  isSessionExpired, markSessionStartIfMissing, redirectToPortal,
} from "@/lib/ssoSession";

const PUBLIC_PATHS = ["/terms", "/privacy", "/forgot-password", "/update-password"];

export function SsoGuard({ children }: { children: ReactNode }) {
  const { session, loading, isOptimisticallyLoggingIn, signOut } = useAuth();
  const { pathname } = useLocation();
  const isPublic = PUBLIC_PATHS.includes(pathname);
  const redirecting = useRef(false);
  const pending = loading || isOptimisticallyLoggingIn;

  useEffect(() => {
    if (pending || isPublic) return;
    const goToSignIn = () => {
      if (redirecting.current) return;
      redirecting.current = true;
      clearLocalSession();
      redirectToPortal(true);
    };
    if (!session) {
      if (!hasSsoCallbackParams()) goToSignIn();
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

  if (isPublic) return <>{children}</>;
  if (pending || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }
  return <>{children}</>;
}
