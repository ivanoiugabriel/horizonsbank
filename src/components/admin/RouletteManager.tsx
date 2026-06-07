import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2, Plus, Gift } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Prize = { id: string; name: string; stock: number };

export function RouletteManager() {
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [name, setName] = useState("");
  const [stock, setStock] = useState<number>(1);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("arena_roulette_prizes")
      .select("id, name, stock")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Eroare premii: ${error.message}`);
      return;
    }
    setPrizes((data as Prize[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || stock < 1) {
      toast.error("Nume și stoc valide necesare.");
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from("arena_roulette_prizes")
      .insert({ name: name.trim(), stock });
    setLoading(false);
    if (error) {
      toast.error(`Inserare eșuată: ${error.message}`);
      return;
    }
    toast.success("Premiu adăugat.");
    setName("");
    setStock(1);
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

      <form onSubmit={add} className="flex flex-col md:flex-row gap-3 mb-6">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nume premiu"
          className="flex-1 rounded-md border border-white/10 bg-midnight-deep px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-gold focus:outline-none"
        />
        <input
          type="number"
          min={1}
          value={stock}
          onChange={(e) => setStock(Number(e.target.value))}
          placeholder="Stoc"
          className="w-full md:w-32 rounded-md border border-white/10 bg-midnight-deep px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gold px-5 py-2.5 font-serif text-xs uppercase tracking-[0.2em] text-midnight-deep hover:bg-gold-light disabled:opacity-60"
        >
          <Plus className="h-4 w-4" /> Adaugă
        </button>
      </form>

      {prizes.length === 0 ? (
        <p className="text-sm text-white/45 text-center py-8">Niciun premiu activ.</p>
      ) : (
        <ul className="divide-y divide-white/5">
          {prizes.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-3">
              <span className="flex-1 font-serif text-white">{p.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-[0.2em] text-white/50">Stoc</span>
                <input
                  type="number"
                  min={0}
                  value={p.stock}
                  onChange={(e) => updateStock(p.id, Number(e.target.value))}
                  className="w-20 rounded-md border border-white/10 bg-midnight-deep px-2 py-1 text-sm text-gold text-center focus:border-gold focus:outline-none"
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
