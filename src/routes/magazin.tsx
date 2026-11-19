import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShoppingBag,
  Coins,
  Package,
  Sparkles,
  CheckCircle2,
  Lock,
  Archive,
  Layers,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { AddShopItemForm } from "@/components/AddShopItemForm";

export const Route = createFileRoute("/magazin")({
  head: () => ({
    meta: [
      { title: "Magazin Universitar — Horizons Arena" },
      { name: "description", content: "Articolele și inventarul tău din magazinul Horizons Arena." },
      { property: "og:title", content: "Magazin Universitar — Horizons Arena" },
      { property: "og:description", content: "Articolele și inventarul tău din magazinul Horizons Arena." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MagazinPage,
});

type ShopItem = {
  id: string;
  name: string;
  description: string;
  category: "titlu" | "scutire" | "cosmetic" | "avantaj" | "altele";
  price: number;
  image_url: string | null;
  active: boolean;
  total_stock: number;
  is_archived: boolean;
};

type InventoryRow = {
  id: string;
  item_id: string | null;
  card_id: string | null;
  used: boolean;
  acquired_at: string;
  arena_shop_items: ShopItem | null;
};

type CardRow = {
  id: string;
  name: string | null;
  description: string | null;
  image_url: string | null;
  rarity: string | null;
};

const CATEGORY_LABEL: Record<ShopItem["category"], string> = {
  titlu: "Titlu",
  scutire: "Scutire",
  cosmetic: "Cosmetic",
  avantaj: "Avantaj",
  altele: "Altele",
};

function categoryVariant(c: ShopItem["category"]) {
  switch (c) {
    case "titlu":
      return "default";
    case "scutire":
      return "secondary";
    case "cosmetic":
      return "outline";
    default:
      return "secondary" as const;
  }
}

function MagazinPage() {
  const { user, session, profile, loading, refreshProfile } = useAuth();
  const [items, setItems] = useState<ShopItem[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [ownedItems, setOwnedItems] = useState<{ id: string; item_id: string; arena_shop_items: ShopItem | null }[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);

  const [cards, setCards] = useState<Record<string, CardRow>>({});

  const isAdmin = profile?.role === "admin";
  const userId = user?.id;

  const loadAll = useCallback(async () => {
    setFetching(true);
    let q = supabase.from("arena_shop_items").select("*").order("price", { ascending: true });
    if (!isAdmin) {
      q = q
        .eq("active", true)
        .eq("is_archived", false)
        .or("total_stock.gt.0,total_stock.eq.-1");
    }
    const { data: shop } = await q;
    setItems((shop as ShopItem[]) ?? []);

    if (userId) {
      type RawRow = {
        id: string;
        item_id: string | null;
        card_id: string | null;
        used: boolean;
        acquired_at: string;
        arena_shop_items: ShopItem | null;
      };

      // Fetch tot inventarul fără a elimina rândurile unde card_id este null.
      const { data, error: invErr } = await supabase
        .from("arena_inventory")
        .select("*, arena_shop_items(*)")
        .eq("user_id", userId);
      console.log("Inventory Data:", data);
      if (invErr) console.log("Inventory Error:", invErr);

      let rawRows = ((data as RawRow[]) ?? []).sort(
        (a, b) => new Date(b.acquired_at).getTime() - new Date(a.acquired_at).getTime(),
      );

      if (invErr) {
        const { data: baseRows, error: baseErr } = await supabase
          .from("arena_inventory")
          .select("*")
          .eq("user_id", userId)
          .order("acquired_at", { ascending: false });
        if (baseErr) console.log("Inventory fallback error:", baseErr);

        const fallbackRows = ((baseRows as Omit<RawRow, "arena_shop_items">[]) ?? []).map(
          (row) => ({
            ...row,
            arena_shop_items: null,
          }),
        );
        const itemIds = Array.from(
          new Set(fallbackRows.map((r) => r.item_id).filter(Boolean) as string[]),
        );
        const shopItemsById: Record<string, ShopItem> = {};
        if (itemIds.length > 0) {
          const { data: fallbackItems, error: itemsErr } = await supabase
            .from("arena_shop_items")
            .select("*")
            .in("id", itemIds);
          if (itemsErr) console.log("Inventory shop item fallback error:", itemsErr);
          for (const item of (fallbackItems as ShopItem[]) ?? []) shopItemsById[item.id] = item;
        }
        rawRows = fallbackRows.map((row) => ({
          ...row,
          arena_shop_items: row.item_id ? (shopItemsById[row.item_id] ?? null) : null,
        }));
      }

      const cardsMap: Record<string, CardRow> = {};
      const cardIds = Array.from(
        new Set(rawRows.map((r) => r.card_id).filter(Boolean) as string[]),
      );
      if (cardIds.length > 0) {
        const { data: cardRows } = await supabase.from("cards").select("*").in("id", cardIds);
        for (const card of (cardRows as CardRow[]) ?? []) cardsMap[card.id] = card;
      }
      setCards(cardsMap);

      const merged: InventoryRow[] = rawRows.map((r) => ({
        id: r.id,
        item_id: r.item_id,
        card_id: r.card_id,
        used: r.used,
        acquired_at: r.acquired_at,
        arena_shop_items: r.arena_shop_items,
      }));
      setInventory(merged);

      // Fetch profile_shop_items (new secure inventory table)
      const { data: psi, error: psiErr } = await supabase
        .from("profile_shop_items")
        .select("id, item_id, arena_shop_items(*)")
        .eq("user_id", userId);
      if (psiErr) console.log("profile_shop_items error:", psiErr);
      setOwnedItems(
        ((psi as unknown as { id: string; item_id: string; arena_shop_items: ShopItem | null }[]) ?? []),
      );
    }
    setFetching(false);
  }, [userId, isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const ownedIds = new Set<string>([
    ...(inventory.map((i) => i.item_id).filter(Boolean) as string[]),
    ...ownedItems.map((o) => o.item_id),
  ]);
  const shopInventory = inventory.filter((r) => r.item_id);
  const cardInventory = inventory.filter((r) => r.card_id);

  const handleBuy = async (item: ShopItem) => {
    if (!user) {
      toast.error("Conectează-te pentru a cumpăra.");
      return;
    }
    setBusy(item.id);
    const { error } = await supabase.rpc("buy_shop_item", {
      p_user_id: user.id,
      p_item_id: item.id,
      p_price: item.price,
      p_item_name: item.name,
    });
    setBusy(null);
    if (error) {
      console.error("buy_shop_item error:", error);
      toast.error(error.message || "Eroare la cumpărare");
      return;
    }
    toast.success("Articol cumpărat cu succes!");
    await Promise.all([refreshProfile(), loadAll()]);
  };

  const handleUse = async (inv: InventoryRow) => {
    if (!user || !inv.arena_shop_items) return;
    setBusy(inv.id);
    const { error } = await supabase.rpc("use_inventory_item", { p_user_id: user.id, p_inv: inv.id });
    setBusy(null);
    if (error) {
      toast.error("Eroare: " + error.message);
      return;
    }
    if (inv.arena_shop_items.category === "scutire") {
      toast.success("Cererea de scutire a fost trimisă către Decanat/Admin.");
    } else {
      toast.success("Articol folosit.");
    }
    await loadAll();
  };

  const handleActivateTitle = async (titleName: string) => {
    if (!user) return;
    const clean = titleName.replace(/^Titlu:\s*/i, "");
    const { error } = await supabase.rpc("set_active_title", { p_user_id: user.id, p_title: clean });
    if (error) return toast.error("Eroare: " + error.message);
    toast.success(`Titlu activ: ${clean}`);
    await refreshProfile();
  };

  if (loading) return <div className="p-12 text-center text-muted-foreground">Se încarcă...</div>;
  if (!session)
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-[hsl(var(--mh-gold))]" />
        <h1 className="text-3xl font-bold">Magazin Universitar</h1>
        <p className="mt-2 text-muted-foreground">Conectează-te pentru a accesa magazinul.</p>
      </main>
    );

  const locked = profile?.approval_status !== "approved";

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <ShoppingBag className="h-7 w-7 text-[hsl(var(--mh-gold))]" />
            Magazin Universitar
          </h1>
          <p className="mt-1 text-muted-foreground">
            Cheltuie creditele Horizons pe titluri, scutiri și cosmetice.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[hsl(var(--mh-gold))]/40 bg-[hsl(var(--mh-gold))]/10 px-4 py-2">
          <Coins className="h-4 w-4 text-[hsl(var(--mh-gold))]" />
          <span className="text-sm text-muted-foreground">Credite:</span>
          <span className="font-mono font-bold text-[hsl(var(--mh-gold))]">
            {profile?.credits ?? 0} HC
          </span>
        </div>
      </div>

      {locked && (
        <Card className="mt-6 border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex items-center gap-3 p-5">
            <Lock className="h-5 w-5 text-amber-500" />
            <p className="text-sm">
              Contul tău este în curs de aprobare. Nu poți efectua cumpărături până la validare.
            </p>
          </CardContent>
        </Card>
      )}

      {isAdmin && (
        <div className="mt-6">
          <AddShopItemForm onCreated={loadAll} />
        </div>
      )}

      <Tabs defaultValue="shop" className="mt-8">
        <TabsList>
          <TabsTrigger value="shop">
            <ShoppingBag className="mr-2 h-4 w-4" /> Magazin
          </TabsTrigger>
          <TabsTrigger value="inventory">
            <Package className="mr-2 h-4 w-4" /> Inventar (
            {shopInventory.length + cardInventory.length + ownedItems.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="shop" className="mt-6">
          {fetching ? (
            <p className="py-12 text-center text-muted-foreground">Se încarcă articolele...</p>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">
              Nu există articole disponibile.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const canAfford = (profile?.credits ?? 0) >= item.price;
                const owned = ownedIds.has(item.id);
                const outOfStock = item.total_stock <= 0 || item.is_archived;
                return (
                  <Card
                    key={item.id}
                    className="flex flex-col overflow-hidden border-border/60 bg-card/60 transition-colors hover:border-[hsl(var(--mh-gold))]/50"
                  >
                    {item.image_url && (
                      <div className="aspect-video w-full overflow-hidden bg-muted">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={categoryVariant(item.category)}>
                            {CATEGORY_LABEL[item.category]}
                          </Badge>
                          {outOfStock && (
                            <Badge variant="destructive" className="gap-1">
                              <Archive className="h-3 w-3" /> Arhivat
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-[hsl(var(--mh-gold))]">
                          <Coins className="h-4 w-4" />
                          <span className="font-mono font-bold">{item.price}</span>
                        </div>
                      </div>
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <CardDescription>{item.description}</CardDescription>
                      <p className="text-xs text-muted-foreground">
                        {item.total_stock > 0 ? `${item.total_stock} rămase` : "Stoc epuizat"}
                      </p>
                    </CardHeader>
                    <CardContent className="mt-auto space-y-3">
                      {item.category === "titlu" && (
                        <TitlePreview
                          name={profile?.full_name ?? profile?.email ?? "Student"}
                          title={item.name.replace(/^Titlu:\s*/i, "")}
                        />
                      )}
                      <Button
                        className="w-full bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
                        disabled={owned || outOfStock || !canAfford || locked || busy === item.id}
                        onClick={() => handleBuy(item)}
                      >
                        {busy === item.id
                          ? "Se procesează..."
                          : owned
                            ? "Deja deținut"
                            : outOfStock
                              ? "Stoc epuizat"
                              : !canAfford
                                ? "Credite insuficiente"
                                : `Cumpără • ${item.price} HC`}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="inventory" className="mt-6">
          {fetching ? (
            <p className="py-12 text-center text-muted-foreground">Se încarcă inventarul...</p>
          ) : shopInventory.length === 0 && cardInventory.length === 0 && ownedItems.length === 0 ? (
            <Card className="border-border/50 bg-card/50">
              <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
                <Package className="h-10 w-10 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Nu ai încă articole. Vizitează magazinul pentru a cumpăra.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Tabs defaultValue="obiecte" className="w-full">
              <TabsList>
                <TabsTrigger value="obiecte">
                  <ShoppingBag className="mr-2 h-4 w-4" /> Obiecte Magazin ({shopInventory.length + ownedItems.length})
                </TabsTrigger>
                <TabsTrigger value="carduri">
                  <Layers className="mr-2 h-4 w-4" /> Colecție Carduri ({cardInventory.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="obiecte" className="mt-6 space-y-6">
                {ownedItems.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {ownedItems.map((row) => {
                      const it = row.arena_shop_items;
                      const name = it?.name ?? "Articol indisponibil";
                      const category: ShopItem["category"] = it?.category ?? "altele";
                      return (
                        <Card key={row.id} className="overflow-hidden border-border/60 bg-card/60">
                          {it?.image_url && (
                            <div className="aspect-video w-full overflow-hidden bg-muted">
                              <img src={it.image_url} alt={name} className="h-full w-full object-cover" />
                            </div>
                          )}
                          <CardHeader className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Badge variant={categoryVariant(category)}>
                                {CATEGORY_LABEL[category]}
                              </Badge>
                              <span className="inline-flex items-center gap-1 rounded-full border border-[hsl(var(--mh-gold))]/40 bg-[hsl(var(--mh-gold))]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[hsl(var(--mh-gold))]">
                                <CheckCircle2 className="h-3 w-3" /> Deținut
                              </span>
                            </div>
                            <CardTitle className="text-base">{name}</CardTitle>
                            {it?.description && (
                              <CardDescription className="text-xs">{it.description}</CardDescription>
                            )}
                          </CardHeader>
                        </Card>
                      );
                    })}
                  </div>
                )}
                {shopInventory.length === 0 && ownedItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Nu ai încă obiecte din magazin.
                  </p>
                ) : shopInventory.length === 0 ? null : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {shopInventory.map((row) => {
                      const it = row.arena_shop_items;
                      const name = it?.name ?? "Articol indisponibil";
                      const category: ShopItem["category"] = it?.category ?? "altele";
                      const titleClean = name.replace(/^Titlu:\s*/i, "");
                      const isActiveTitle =
                        category === "titlu" && profile?.active_title === titleClean;
                      return (
                        <Card key={row.id} className="overflow-hidden border-border/60 bg-card/60">
                          {it?.image_url && (
                            <div className="aspect-video w-full overflow-hidden bg-muted">
                              <img
                                src={it.image_url}
                                alt={name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          )}
                          <CardHeader className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Badge variant={categoryVariant(category)}>
                                {CATEGORY_LABEL[category]}
                              </Badge>
                              {row.used && (
                                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Folosit
                                </span>
                              )}
                            </div>
                            <CardTitle className="text-base">{name}</CardTitle>
                            {it?.description && (
                              <CardDescription className="text-xs">
                                {it.description}
                              </CardDescription>
                            )}
                            <p className="text-[11px] text-muted-foreground">
                              Achiziționat: {new Date(row.acquired_at).toLocaleDateString("ro-RO")}
                            </p>
                          </CardHeader>
                          <CardContent className="space-y-2">
                            {category === "titlu" && it && (
                              <>
                                <TitlePreview
                                  name={profile?.full_name ?? profile?.email ?? "Student"}
                                  title={titleClean}
                                />
                                <Button
                                  variant={isActiveTitle ? "secondary" : "default"}
                                  className="w-full"
                                  disabled={isActiveTitle}
                                  onClick={() => handleActivateTitle(name)}
                                >
                                  {isActiveTitle ? "Titlu activ" : "Activează titlu"}
                                </Button>
                              </>
                            )}
                            {category === "scutire" && !row.used && it && (
                              <Button
                                className="w-full"
                                disabled={busy === row.id}
                                onClick={() => handleUse(row)}
                              >
                                {busy === row.id ? "Se trimite..." : "Folosește"}
                              </Button>
                            )}
                            {category !== "titlu" && category !== "scutire" && !row.used && it && (
                              <Button
                                variant="outline"
                                className="w-full"
                                disabled={busy === row.id}
                                onClick={() => handleUse(row)}
                              >
                                Folosește
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="carduri" className="mt-6">
                {cardInventory.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Nu ai încă carduri în colecție.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {cardInventory.map((row) => {
                      const c = row.card_id ? cards[row.card_id] : null;
                      return (
                        <Card key={row.id} className="overflow-hidden border-border/60 bg-card/60">
                          {c?.image_url && (
                            <div className="aspect-[3/4] w-full overflow-hidden bg-muted">
                              <img
                                src={c.image_url}
                                alt={c.name ?? "Card"}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          )}
                          <CardHeader className="space-y-1">
                            <div className="flex items-center justify-between">
                              <Badge variant="outline">Card</Badge>
                              {c?.rarity && <Badge variant="secondary">{c.rarity}</Badge>}
                            </div>
                            <CardTitle className="text-base">
                              {c?.name ?? "Card indisponibil"}
                            </CardTitle>
                            {c?.description && (
                              <CardDescription className="text-xs">{c.description}</CardDescription>
                            )}
                            <p className="text-[11px] text-muted-foreground">
                              Obținut: {new Date(row.acquired_at).toLocaleDateString("ro-RO")}
                            </p>
                          </CardHeader>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
}

function TitlePreview({ name, title }: { name: string; title: string }) {
  return (
    <div className="rounded-lg border border-[hsl(var(--mh-gold))]/30 bg-[hsl(var(--mh-primary))]/40 p-3">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Previzualizare</p>
      <p className="mt-1 text-sm">
        <Sparkles className="mr-1 inline h-3.5 w-3.5 text-[hsl(var(--mh-gold))]" />
        <span className="font-semibold text-[hsl(var(--mh-gold))]">{title}</span>{" "}
        <span className="text-foreground/90">{name}</span>
      </p>
    </div>
  );
}
