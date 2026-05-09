import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, LogOut, GraduationCap, ShieldCheck, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase, type Notification } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Header() {
  const { session, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [notifs, setNotifs] = useState<Notification[]>([]);

  const isStaff = profile?.role === "admin" || profile?.role === "dean" || profile?.role === "secretary";

  useEffect(() => {
    if (!session?.user) return;
    const load = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(30);
      setNotifs((data as Notification[]) ?? []);
    };
    load();
    const ch = supabase
      .channel("notif")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${session.user.id}` },
        load,
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [session?.user?.id]);

  const unread = notifs.filter((n) => !n.read_status).length;

  const markAllRead = async () => {
    if (!session?.user) return;
    await supabase
      .from("notifications")
      .update({ read_status: true })
      .eq("user_id", session.user.id)
      .eq("read_status", false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[hsl(var(--mh-primary))] to-[hsl(var(--mh-primary-light))] text-[hsl(var(--mh-gold))]">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-bold tracking-tight">Mine Horizons</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link
            to="/"
            className="rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&.active]:text-[hsl(var(--mh-gold))]"
            activeOptions={{ exact: true }}
          >
            Universitate
          </Link>
          <Link
            to="/banca"
            className="rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&.active]:text-[hsl(var(--mh-gold))]"
          >
            Bancă
          </Link>
          <Link
            to="/magazin"
            className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&.active]:text-[hsl(var(--mh-gold))]"
          >
            <ShoppingBag className="h-4 w-4" />
            Magazin
          </Link>
          {isStaff && (
            <Link
              to="/admin"
              className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-[hsl(var(--mh-gold))]/40 px-3 py-2 text-sm font-medium text-[hsl(var(--mh-gold))] transition-colors hover:bg-[hsl(var(--mh-gold))]/10 [&.active]:bg-[hsl(var(--mh-gold))]/15"
            >
              <ShieldCheck className="h-4 w-4" />
              Staff Dashboard
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {session && isStaff && (
            <DropdownMenu onOpenChange={(o) => !o && markAllRead()}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-5 w-5" />
                  {unread > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[hsl(var(--mh-gold))] px-1 text-[10px] font-bold text-[hsl(var(--mh-primary))]">
                      {unread}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Notificări</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifs.length === 0 && (
                  <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                    Nicio notificare
                  </div>
                )}
                {notifs.map((n) => (
                  <DropdownMenuItem
                    key={n.id}
                    className="flex flex-col items-start gap-1"
                    onClick={() => navigate({ to: "/admin" })}
                  >
                    <span className={n.read_status ? "text-muted-foreground" : "font-medium"}>
                      {n.message}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(n.created_at).toLocaleString("ro-RO")}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {session ? (
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Deconectare
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
