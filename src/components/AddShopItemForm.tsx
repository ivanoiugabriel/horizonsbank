import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { Plus, Upload } from "lucide-react";

type Props = { onCreated?: () => void };

export function AddShopItemForm({ onCreated }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<number>(100);
  const [stock, setStock] = useState<number>(1);
  const [category, setCategory] = useState<"titlu" | "altele">("altele");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setName("");
    setDescription("");
    setPrice(100);
    setStock(1);
    setCategory("altele");
    setFile(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Nume Produs obligatoriu");
    if (price < 0) return toast.error("Preț invalid");
    if (stock < 0) return toast.error("Stoc invalid");
    setBusy(true);
    try {
      let image_url: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("shop-images")
          .upload(path, file, { cacheControl: "3600", upsert: false });
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("shop-images").getPublicUrl(path);
        image_url = data.publicUrl;
      }
      const { error } = await supabase.from("arena_shop_items").insert({
        name: name.trim(),
        description: description.trim() || null,
        category,
        price,
        total_stock: stock,
        is_archived: false,
        active: true,
        image_url,
      });
      if (error) throw error;
      toast.success("Produs adăugat în magazin!");
      reset();
      onCreated?.();
    } catch (err) {
      const m = err instanceof Error ? err.message : "Eroare necunoscută";
      toast.error("Eroare: " + m);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-[hsl(var(--mh-gold))]/30 bg-card/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Plus className="h-5 w-5 text-[hsl(var(--mh-gold))]" />
          Adaugă Produs
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="name">Nume Produs</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="desc">Descriere</Label>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={500} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">Preț (HC)</Label>
            <Input id="price" type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value))} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stock">Cantitate Disponibilă</Label>
            <Input id="stock" type="number" min={0} value={stock} onChange={(e) => setStock(Number(e.target.value))} required />
          </div>
          <div className="space-y-2">
            <Label>Categorie</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as "titlu" | "altele")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="titlu">Titlu</SelectItem>
                <SelectItem value="altele">Obiecte</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="img" className="flex items-center gap-2">
              <Upload className="h-4 w-4" /> Încarcă Poza
            </Label>
            <Input id="img" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="md:col-span-2">
            <Button
              type="submit"
              disabled={busy}
              className="w-full bg-[hsl(var(--mh-gold))] text-[hsl(var(--mh-primary))] hover:bg-[hsl(var(--mh-gold))]/90"
            >
              {busy ? "Se adaugă..." : "Adaugă în Magazin"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
