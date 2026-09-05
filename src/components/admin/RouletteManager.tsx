import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { Trash2, Plus, Gift } from "lucide-react";
import { supabase } from "@/lib/supabase";

type PrizeType = "credits" | "item";
type ShopItem = { id: string; name: string };
type Prize = {
  id: string;
  name: string;
  stock: number;
  prize_type: PrizeType;
  reward_amount: number | null;
  item_id: string | null;
  item?: ShopItem | null;
};

export function RouletteManager() {
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [name, setName] = useState("");
  const [stock, setStock] = useState<number>(1);
  const [prizeType, setPrizeType] = useState<PrizeType>("credits");
  const [rewardAmount, setRewardAmount] = useState<number>(50);
  const [itemId, setItemId] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("arena_roulette_prizes")
      .select("id, name, stock, prize_type, reward_amount, item_id, item:arena_shop_items(id, name)")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Eroare premii: ${error.message}`);
      return;
    }
    setPrizes((data as unknown as Prize[]) ?? []);
  };

  const loadShopItems = async () => {
    const { data, error } = await supabase
      .from("arena_shop_items")
      .select("id, name")
      .order("name", { ascending: true });
    if (error) {
      toast.error(`Eroare items: ${error.message}`);
      return;
    }
    setShopItems((data as ShopItem[]) ?? []);
  };

  useEffect(() => {
    load();
    loadShopItems();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || stock < 1) {
      toast.error("Nume și stoc valide necesare.");
      return;
    }
    if (prizeType === "credits" && rewardAmount < 1) {
      toast.error("Pentru credite, valoarea trebuie să fie ≥ 1.");
      return;
    }
    if (prizeType === "item" && !itemId) {
      toast.error("Selectează un item din magazin.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("arena_roulette_prizes").insert({
      name: name.trim(),
      stock,
      prize_type: prizeType,
      reward_amount: prizeType === "credits" ? rewardAmount : null,
      item_id: prizeType === "item" ? itemId : null,
    });
    setLoading(false);
    if (error) {
      toast.error(`Inserare eșuată: ${error.message}`);
      return;
    }
    toast.success("Premiu adăugat.");
    setName("");
    setStock(1);
    setRewardAmount(50);
    setItemId("");
    setPrizeType("credits");
    load();
  };

  const remove = async (id: string) => {
    const prev = prizes;
    setPrizes((p) => p.filter((x) => x.id !== id));
    const { error } = await supabase.from("arena_roulette_prizes").delete().eq("id", id);
    if (error) {
      setPrizes(prev);
      toast.error(`Ștergere eșuată: ${error.message}`);
    } else toast.success("Premiu șters.");
  };

  const updateStock = async (id: string, newStock: number) => {
    if (newStock < 0) return;
    const prev = prizes;
    setPrizes((p) => p.map((x) => (x.id === id ? { ...x, stock: newStock } : x)));
    const { error } = await supabase
      .from("arena_roulette_prizes")
      .update({ stock: newStock })
      .eq("id", id);
    if (error) {
      setPrizes(prev);
      toast.error(`Actualizare eșuată: ${error.message}`);
    }
  };

  return (
    <section className="rounded-lg border border-white/10 bg-midnight/60 p-6">
      <div className="flex items-center gap-3 mb-4">
        <Gift className="h-5 w-5 text-gold" />
        <h3 className="font-serif text-xl text-white">Manager Ruletă</h3>
      </div>

      <form onSubmit={add} className="space-y-3 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nume premiu (afișat pe ruletă)"
            className="md:col-span-6 rounded-md border border-gold/30 bg-midnight-deep px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-gold focus:outline-none"
          />
          <div className="md:col-span-4 flex items-center gap-2 rounded-md border border-gold/30 bg-midnight-deep p-1">
            <button
              type="button"
              onClick={() => setPrizeType("credits")}
              className={`flex-1 rounded-sm px-3 py-1.5 text-xs font-serif uppercase tracking-[0.2em] transition-colors ${
                prizeType === "credits" ? "bg-gold text-midnight-deep" : "text-white/60 hover:text-white"
              }`}
            >
              Credits
            </button>
            <button
              type="button"
              onClick={() => setPrizeType("item")}
              className={`flex-1 rounded-sm px-3 py-1.5 text-xs font-serif uppercase tracking-[0.2em] transition-colors ${
                prizeType === "item" ? "bg-gold text-midnight-deep" : "text-white/60 hover:text-white"
              }`}
            >
              Item
            </button>
          </div>
          <input
            type="number"
            min={1}
            value={stock}
            onChange={(e) => setStock(Number(e.target.value))}
            placeholder="Stoc"
            className="md:col-span-2 rounded-md border border-gold/30 bg-midnight-deep px-3 py-2.5 text-sm text-white text-center focus:border-gold focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {prizeType === "credits" ? (
            <input
              type="number"
              min={1}
              value={rewardAmount}
              onChange={(e) => setRewardAmount(Number(e.target.value))}
              placeholder="Câte credite primește câștigătorul"
              className="md:col-span-10 rounded-md border border-gold/30 bg-midnight-deep px-4 py-2.5 text-sm text-gold focus:border-gold focus:outline-none"
            />
          ) : (
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="md:col-span-10 rounded-md border border-gold/30 bg-midnight-deep px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            >
              <option value="">— Selectează item din magazin —</option>
              {shopItems.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="submit"
            disabled={loading}
            className="md:col-span-2 inline-flex items-center justify-center gap-2 rounded-md bg-gold px-5 py-2.5 font-serif text-xs uppercase tracking-[0.2em] text-midnight-deep hover:bg-gold-light disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> Adaugă
          </button>
        </div>
      </form>

      {prizes.length === 0 ? (
        <p className="text-sm text-white/45 text-center py-8">Niciun premiu activ.</p>
      ) : (
        <ul className="divide-y divide-white/5">
          {prizes.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-3">
              <span className="flex-1 font-serif text-white">
                {p.name}
                <span className="ml-2 inline-flex items-center rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 font-sans text-[10px] uppercase tracking-[0.2em] text-gold">
                  {p.prize_type === "credits"
                    ? `${p.reward_amount ?? 0} CR`
                    : p.item?.name
                      ? `Item: ${p.item.name}`
                      : "Item"}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-[0.2em] text-white/50">Stoc</span>
                <input
                  type="number"
                  min={0}
                  value={p.stock}
                  onChange={(e) => updateStock(p.id, Number(e.target.value))}
                  className="w-20 rounded-md border border-gold/30 bg-midnight-deep px-2 py-1 text-sm text-gold text-center focus:border-gold focus:outline-none"
                />
              </div>
              <button
                onClick={() => remove(p.id)}
                className="rounded-sm border border-[#e57373]/40 bg-[#e57373]/10 p-2 text-[#e57373] hover:bg-[#e57373]/20"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
