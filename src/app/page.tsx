"use client";

import { useEffect, useMemo, useState } from "react";

type Item = {
  id: string;
  type: "upload" | "youtube";
  title: string;
  url: string;
  createdAt: string;
};

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<Item | null>(null);
  const [message, setMessage] = useState("");

  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const [ytTitle, setYtTitle] = useState("");
  const [ytUrl, setYtUrl] = useState("");

  async function load() {
    const r = await fetch("/api/library", { cache: "no-store" });
    if (!r.ok) return;
    const data = await r.json();
    setItems(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selected && items.length > 0) setSelected(items[0]);
  }, [items, selected]);

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [items]
  );

  async function submitUpload(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    if (!uploadFile) {
      setMessage("Selecciona un archivo de audio.");
      return;
    }

    const form = new FormData();
    form.set("title", uploadTitle);
    form.set("file", uploadFile);

    const r = await fetch("/api/library", { method: "POST", body: form });
    const data = await r.json();
    if (!r.ok) {
      setMessage(data?.error || "No se pudo subir");
      return;
    }

    setUploadTitle("");
    setUploadFile(null);
    await load();
    setSelected(data.item);
    setMessage("Audio subido ✅");
  }

  async function submitYoutube(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    const r = await fetch("/api/library", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: ytTitle, url: ytUrl }),
    });
    const data = await r.json();
    if (!r.ok) {
      setMessage(data?.error || "No se pudo guardar enlace");
      return;
    }
    setYtTitle("");
    setYtUrl("");
    await load();
    setSelected(data.item);
    setMessage("Enlace de YouTube guardado ✅");
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6">
          <h1 className="text-3xl font-semibold">Music Hub</h1>
          <p className="text-zinc-400">Sube audio, guarda enlaces de YouTube y escucha en un solo sitio.</p>
        </header>

        <section className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 min-h-[420px]">
            {!selected ? (
              <p className="text-zinc-400">No hay contenido todavía.</p>
            ) : selected.type === "upload" ? (
              <div className="space-y-3">
                <h2 className="text-xl font-medium">{selected.title}</h2>
                <audio controls className="w-full" src={selected.url} />
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="text-xl font-medium">{selected.title}</h2>
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-zinc-700">
                  <iframe className="w-full h-full" src={selected.url} title={selected.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <form onSubmit={submitUpload} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
              <h3 className="font-medium">Subir audio</h3>
              <input className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2" placeholder="Título (opcional)" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} />
              <input className="w-full text-sm" type="file" accept="audio/*" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} />
              <button className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 py-2">Subir</button>
            </form>

            <form onSubmit={submitYoutube} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
              <h3 className="font-medium">Añadir YouTube</h3>
              <input className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2" placeholder="Título (opcional)" value={ytTitle} onChange={(e) => setYtTitle(e.target.value)} />
              <input className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2" placeholder="https://youtube.com/watch?v=..." value={ytUrl} onChange={(e) => setYtUrl(e.target.value)} />
              <button className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2">Guardar enlace</button>
            </form>
            {message && <p className="text-sm text-zinc-300">{message}</p>}
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <h3 className="text-lg font-medium mb-3">Biblioteca</h3>
          <div className="space-y-2">
            {sorted.length === 0 ? (
              <p className="text-zinc-400">Vacía por ahora.</p>
            ) : (
              sorted.map((item) => (
                <button key={item.id} onClick={() => setSelected(item)} className="w-full text-left rounded-xl border border-zinc-700 p-3 hover:border-indigo-500">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-zinc-400">{item.type === "upload" ? "Archivo" : "YouTube"} · {new Date(item.createdAt).toLocaleString("es-ES")}</p>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
