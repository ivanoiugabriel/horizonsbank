import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase, authClient } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import {
  HEARTBEAT_SECONDS,
  IDLE_TIMEOUT_MINUTES,
  IDLE_WARNING_MINUTES,
  MAX_CONSECUTIVE_FAILURES,
  getLastActivity,
  isMarkedNotStaff,
  isPresenceConfigured,
  markActivity,
  sendHeartbeat,
} from "@/lib/portalPresence";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TimerReset } from "lucide-react";

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"] as const;
const WARN_AFTER_MS = (IDLE_TIMEOUT_MINUTES - IDLE_WARNING_MINUTES) * 60_000;
const LOGOUT_AFTER_MS = IDLE_TIMEOUT_MINUTES * 60_000;

function formatCountdown(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Staff work-time reporter. Runs only for signed-in users, never blocks the
 * app, and stays silent on any failure. Mounted once at the app root.
 */
export function PortalPresenceTracker() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const userId = session?.user.id ?? null;

  const [warningOpen, setWarningOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(IDLE_WARNING_MINUTES * 60);

  const staffConfirmedRef = useRef(false);
  const failuresRef = useRef(0);
  const stoppedRef = useRef(false);
  const lastLocalActivityRef = useRef(0);
  const loggingOutRef = useRef(false);

  // ── Activity tracking (shared across tabs via localStorage) ─────────────
  useEffect(() => {
    if (!isPresenceConfigured() || !userId) return;

    const onActivity = () => {
      const now = Date.now();
      if (now - lastLocalActivityRef.current < 1000) return; // throttle 1/s
      lastLocalActivityRef.current = now;
      markActivity(now);
    };

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, onActivity, { passive: true });
    }
    markActivity();

    return () => {
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, onActivity);
      }
    };
  }, [userId]);

  // ── Heartbeat loop ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isPresenceConfigured() || !userId) return;
    if (isMarkedNotStaff(userId)) return;

    stoppedRef.current = false;
    failuresRef.current = 0;
    staffConfirmedRef.current = false;
    loggingOutRef.current = false;

    const tick = async () => {
      if (stoppedRef.current) return;
      try {
        const result = await sendHeartbeat(userId);
        if (result === "failed") {
          failuresRef.current += 1;
          if (failuresRef.current >= MAX_CONSECUTIVE_FAILURES) stoppedRef.current = true;
        } else if (result === "not-staff") {
          stoppedRef.current = true;
        } else {
          failuresRef.current = 0;
          if (result === "counted") staffConfirmedRef.current = true;
        }
      } catch {
        /* never break the app */
      }
    };

    void tick(); // first heartbeat right after sign-in
    const interval = setInterval(() => void tick(), HEARTBEAT_SECONDS * 1000);
    return () => clearInterval(interval);
  }, [userId]);

  // ── Inactivity logout (staff only, after counted === true) ───────────────
  useEffect(() => {
    if (!isPresenceConfigured() || !userId) return;

    const check = setInterval(() => {
      if (!staffConfirmedRef.current || loggingOutRef.current) return;

      const idleMs = Date.now() - getLastActivity();

      if (idleMs >= LOGOUT_AFTER_MS) {
        loggingOutRef.current = true;
        setWarningOpen(false);
        void authClient
          .auth.signOut({ scope: "local" })
          .catch(() => undefined)
          .finally(() => {
            toast.error("Ai fost deconectat din cauza inactivității.");
            void navigate({ to: "/" });
          });
        return;
      }

      if (idleMs >= WARN_AFTER_MS) {
        setSecondsLeft(Math.max(0, Math.ceil((LOGOUT_AFTER_MS - idleMs) / 1000)));
        setWarningOpen(true);
      } else {
        // Activity happened in this or another tab — close the warning.
        setWarningOpen(false);
      }
    }, 1000);

    return () => clearInterval(check);
  }, [userId, navigate]);

  const handleImHere = () => {
    markActivity();
    setWarningOpen(false);
  };

  if (!userId) return null;

  return (
    <Dialog open={warningOpen} onOpenChange={(open) => { if (open) setWarningOpen(true); }}>
      <DialogContent
        className="border-border bg-card text-foreground sm:max-w-md"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-muted text-primary">
            <TimerReset className="h-6 w-6" />
          </div>
          <DialogTitle className="text-center font-serif text-xl text-foreground">
            Ești încă aici?
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
            Nu am detectat activitate recentă. Vei fi deconectat în{" "}
            <span className="font-semibold tabular-nums text-primary">{formatCountdown(secondsLeft)}</span>.
          </DialogDescription>
        </DialogHeader>
        <Button
          onClick={handleImHere}
          className="mt-2 w-full border border-border bg-muted font-sans text-xs uppercase tracking-[0.3em] text-primary hover:bg-primary hover:text-primary-foreground"
        >
          Sunt aici
        </Button>
      </DialogContent>
    </Dialog>
  );
}
