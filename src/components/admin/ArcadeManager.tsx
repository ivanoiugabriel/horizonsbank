import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Plus, Trash2, Terminal, Bug } from "lucide-react";
import { toast } from "@/lib/toast";
import { supabase } from "@/lib/supabase";

const inputCls =
  "w-full rounded-md border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-text-tertiary focus:border-primary focus:outline-none";
const btnCls =
  "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 font-sans text-xs uppercase tracking-[0.2em] text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";

type Enigma = {
  id: string;
  title: string | null;
  description: string | null;
  image_url: string | null;
  is_active: boolean | null;
};

type BugRow = {
  id: string;
  text_complet: string;
  cuvant_gresit: string;
  dificultate: string | null;
  is_active: boolean | null;
};

export function ArcadeManager() {
  return (
    <div className="mt-8 flex flex-col gap-8">
      <CtfManager />
      <BugManager />
    </div>
  );
}

function CtfManager() {
  const [rows, setRows] = useState<Enigma[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("arena_ctf_enigmas")
      .select("id, title, description, image_url, is_active")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Eroare enigme: ${error.message}`);
      return;
    }
    setRows((data as Enigma[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !secret.trim()) {
      toast.error("Titlu și răspuns secret necesare.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("arena_ctf_enigmas").insert({
      title: title.trim(),
      description: description.trim() || null,
      image_url: imageUrl.trim() || null,
      secret_answer: secret.trim(),
      is_active: isActive,
    });
    setSaving(false);
    if (error) {
      toast.error(`Inserare eșuată: ${error.message}`);
      return;
    }
    toast.success("Enigmă adăugată.");
    setTitle("");
    setDescription("");
    setImageUrl("");
    setSecret("");
    load();
  };

  const toggle = async (row: Enigma) => {
    const { error } = await supabase
      .from("arena_ctf_enigmas")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (error) toast.error(error.message);
    else load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("arena_ctf_enigmas").delete().eq("id", id);
    if (error) toast.error(`Ștergere eșuată: ${error.message}`);
    else {
      toast.success("Enigmă ștearsă.");
      load();
    }
  };

  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-3">
        <Terminal className="h-5 w-5 text-primary" />
        <h3 className="font-serif text-xl text-foreground">CTF Manager</h3>
      </div>

      <form onSubmit={add} className="mb-6 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titlu enigmă" />
          <input className={inputCls} value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Răspuns secret" />
        </div>
        <textarea
          className={`${inputCls} min-h-24`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descriere / indiciu"
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <input
            className={`${inputCls} md:col-span-7`}
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Image URL (opțional)"
          />
          <Button variant="ghost"
            type="button"
            onClick={() => setIsActive((v) => !v)}
            className={`md:col-span-3 rounded-md border px-4 py-2.5 font-sans text-xs uppercase tracking-[0.2em] transition-colors ${
              isActive ? "border-border bg-accent-badge text-primary" : "border-border bg-card text-muted-foreground"
            }`}
          >
            {isActive ? "Activă" : "Inactivă"}
          </Button>
          <Button variant="ghost" type="submit" disabled={saving} className={`${btnCls} md:col-span-2`}>
            <Plus className="h-4 w-4" /> Adaugă
          </Button>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-text-tertiary">Nicio enigmă.</p>
      ) : (
        <ul className="divide-y divide-white/5">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3">
              <span className="flex-1 truncate font-sans text-foreground">{r.title ?? "—"}</span>
              <Button variant="ghost"
                onClick={() => toggle(r)}
                className={`rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.2em] ${
                  r.is_active ? "border-border text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {r.is_active ? "Activă" : "Inactivă"}
              </Button>
              <Button variant="ghost"
                onClick={() => remove(r.id)}
                className="rounded-sm border border-border bg-accent-badge p-2 text-primary hover:bg-accent-badge"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BugManager() {
  const [rows, setRows] = useState<BugRow[]>([]);
  const [text, setText] = useState("");
  const [word, setWord] = useState("");
  const [difficulty, setDifficulty] = useState("usor");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("arena_spot_bugs")
      .select("id, text_complet, cuvant_gresit, dificultate, is_active")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Eroare bug-uri: ${error.message}`);
      return;
    }
    setRows((data as BugRow[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !word.trim()) {
      toast.error("Text și cuvânt greșit necesare.");
      return;
    }
    if (!text.toLowerCase().includes(word.trim().toLowerCase())) {
      toast.error("Cuvântul greșit nu apare în text.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("arena_spot_bugs").insert({
      text_complet: text.trim(),
      cuvant_gresit: word.trim(),
      dificultate: difficulty,
      is_active: true,
    });
    setSaving(false);
    if (error) {
      toast.error(`Inserare eșuată: ${error.message}`);
      return;
    }
    toast.success("Text adăugat.");
    setText("");
    setWord("");
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("arena_spot_bugs").delete().eq("id", id);
    if (error) toast.error(`Ștergere eșuată: ${error.message}`);
    else {
      toast.success("Șters.");
      load();
    }
  };

  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-3">
        <Bug className="h-5 w-5 text-primary" />
        <h3 className="font-serif text-xl text-foreground">Bug Manager</h3>
      </div>

      <form onSubmit={add} className="mb-6 space-y-3">
        <textarea
          className={`${inputCls} min-h-24`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Text complet"
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <input
            className={`${inputCls} md:col-span-6`}
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="Cuvânt greșit"
          />
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className={`${inputCls} md:col-span-4`}
          >
            <option value="usor">Ușor</option>
            <option value="mediu">Mediu</option>
            <option value="greu">Greu</option>
          </select>
          <Button variant="ghost" type="submit" disabled={saving} className={`${btnCls} md:col-span-2`}>
            <Plus className="h-4 w-4" /> Adaugă
          </Button>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-text-tertiary">Niciun text adăugat.</p>
      ) : (
        <ul className="divide-y divide-white/5">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{r.text_complet}</span>
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-primary">
                {r.cuvant_gresit}
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-text-tertiary">{r.dificultate ?? "—"}</span>
              <Button variant="ghost"
                onClick={() => remove(r.id)}
                className="rounded-sm border border-border bg-accent-badge p-2 text-primary hover:bg-accent-badge"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
