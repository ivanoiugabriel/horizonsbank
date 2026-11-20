import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { ShoppingBag, Plus, Trash2, Package, Loader2, Upload } from "lucide-react";

const CATEGORIES = [
  "Titluri",
  "Scutiri",
  "Bilet de Loterie",
  "Candidatură",
  "Taxe",
  "Card special",
] as const;

type ShopItem = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number;
  stock: number | null;
  category: string | null;
  created_at?: string;
};

export function ShopManager() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [price, setPrice] = useState<number>(100);
  const [stock, setStock] = useState<number>(1);
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [busy, setBusy] = useState(false);

  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("arena_shop_items")
      .select("id, name, description, image_url, price, stock, category, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Eroare la încărcarea produselor: " + error.message);
    } else {
      setItems((data as ShopItem[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const reset = () => {
    setName("");
    setDescription("");
    setFile(null);
    setPrice(100);
    setStock(1);
    setCategory(CATEGORIES[0]);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Nume produs obligatoriu");
    if (price < 0) return toast.error("Preț invalid");
    setBusy(true);
    try {
      let publicUrl = "";
      if (file) {
        const fileName = `${crypto.randomUUID()}-${file.name}`;
        const { error: upErr } = await supabase.storage
          .from("shop-images")
          .upload(fileName, file);
        if (upErr) {
          console.error("Storage upload error:", upErr);
          throw upErr;
        }
        const { data } = supabase.storage.from("shop-images").getPublicUrl(fileName);
        publicUrl = data.publicUrl;
      }

      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        price,
        stock,
        quantity: stock,
        total_stock: stock,
        category,
        image_url: publicUrl,
        image: publicUrl,
        active: true,
        is_active: true,
      };

      const { error } = await supabase.from("arena_shop_items").insert(payload);
      if (error) {
        console.error("Insert error (full object):", error);
        throw error;
      }
      toast.success("Produs adăugat în magazin!");
      reset();
      await fetchItems();
    } catch (err) {
      console.error("ShopManager submit failed:", err);
      const m =
        (err as { message?: string })?.message ||
        (err instanceof Error ? err.message : JSON.stringify(err));
      toast.error("Eroare: " + m);
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!confirm("Ștergi acest produs?")) return;
    setDeletingId(id);
    const { error } = await supabase.from("arena_shop_items").delete().eq("id", id);
    if (error) {
      toast.error("Ștergere eșuată: " + error.message);
    } else {
      toast.success("Produs șters");
      await fetchItems();
    }
    setDeletingId(null);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Add form */}
      <section className="rounded-lg border border-border bg-surface-bar p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-border bg-card text-primary">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-serif text-2xl text-foreground">Adaugă Produs</h2>
            <p className="text-xs text-muted-foreground">Inserează un articol nou în arena_shop_items</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1.5 block font-sans text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Nume Produs
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={120}
              className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block font-sans text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Descriere
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
              className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 flex items-center gap-2 font-sans text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              <Upload className="h-3.5 w-3.5" /> Imagine Produs
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground file:mr-3 file:rounded file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-sans file:uppercase file:tracking-widest file:text-primary-foreground focus:border-primary focus:outline-none"
            />
            {file && (
              <p className="mt-1 text-[11px] text-muted-foreground">{file.name}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block font-sans text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Preț (HC)
            </label>
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              required
              className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-sans text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Stock (-1 = infinit)
            </label>
            <input
              type="number"
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              required
              className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block font-sans text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Categorie
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-md border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-surface-bar text-foreground">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <Button variant="ghost"
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-6 py-3 font-sans text-xs uppercase tracking-[0.3em] text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {busy ? "Se încarcă…" : "Adaugă în Magazin"}
            </Button>
          </div>
        </form>
      </section>

      {/* Existing items */}
      <section className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <Package className="h-5 w-5 text-primary" />
          <h2 className="font-serif text-xl text-foreground">Produse Existente</h2>
          <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-muted-foreground">
            {items.length}
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Se încarcă…</p>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-text-tertiary">Niciun produs în magazin.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-md border border-border bg-surface-bar"
              >
                <div className="aspect-video w-full bg-card">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-text-tertiary">
                      <Package className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-base text-foreground">{item.name}</h3>
                    <span className="font-sans text-sm text-primary whitespace-nowrap">
                      {item.price} HC
                    </span>
                  </div>
                  {item.category && (
                    <span className="inline-flex w-fit items-center rounded-full border border-border bg-muted px-2 py-0.5 font-sans text-[9px] uppercase tracking-[0.25em] text-primary">
                      {item.category}
                    </span>
                  )}
                  <Button variant="ghost"
                    onClick={() => onDelete(item.id)}
                    disabled={deletingId === item.id}
                    className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-sm border border-border bg-accent-badge px-3 py-1.5 font-sans text-[11px] uppercase tracking-[0.2em] text-primary hover:bg-accent-badge disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingId === item.id ? "…" : "Șterge"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
