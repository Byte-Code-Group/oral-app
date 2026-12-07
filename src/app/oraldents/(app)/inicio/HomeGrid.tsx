
"use client";
import { useState } from "react";
import Link from "next/link";
import type { ModuleDef } from "@/lib/modules";
export default function HomeGrid({ modules, favs, userId }: { modules: ModuleDef[]; favs: string[]; userId: string | null }) {
  const [favorites, setFavorites] = useState<string[]>(favs);
  const [openModule, setOpenModule] = useState<ModuleDef | null>(null);
  async function toggleFav(slug: string) {
    const next = favorites.includes(slug) ? favorites.filter((f) => f !== slug) : [...favorites, slug];
    setFavorites(next);
    if (userId) await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: slug, favorite: next.includes(slug) }) });
  }
  return (<>
    <div className="grid md:grid-cols-2 gap-4 mt-4">
      {modules.map((m) => (
        <div key={m.slug} className="card p-5 flex gap-4">
          <div className="w-12 h-12 rounded-full bg-magenta/10 text-magenta flex items-center justify-center text-2xl shrink-0">{m.name.charAt(0)}</div>
          <div className="flex-1">
            <div className="flex items-center gap-2"><h2 className="text-lg text-primary">{m.name}</h2>{m.newTab && <span title="Abrir nova aba" className="text-muted text-sm">↗</span>}</div>
            <p className="text-sm text-muted">{m.desc}</p>
            <div className="flex gap-2 mt-3">
              {m.href ? <a href={m.href} target="_blank" rel="noreferrer" className="btn-primary text-sm">Abrir</a>
              : m.slug === "agenda" ? <Link href="/oraldents/agenda" className="btn-primary text-sm">Abrir</Link>
              : <button className="btn-primary text-sm" onClick={() => setOpenModule(m)}>Abrir</button>}
              <button onClick={() => toggleFav(m.slug)} aria-label={`Favoritar sessão: ${m.name}`} title={`Favoritar sessão: ${m.name}`} className={favorites.includes(m.slug) ? "text-yellow-500 text-xl" : "text-gray-400 text-xl"}>★</button>
            </div>
          </div>
        </div>
      ))}
    </div>
    {openModule && (
      <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center p-4 overflow-auto">
        <div className="bg-white rounded-lg w-full max-w-3xl p-6 mt-10">
          <div className="flex justify-between items-center"><h2 className="text-xl text-primary">{openModule.name}</h2><button className="btn-ghost" onClick={() => setOpenModule(null)}>Voltar para o Menu Inicial</button></div>
          <p className="text-muted mt-2">{openModule.desc}</p>
          <p className="mt-4 text-sm">Use a página do módulo para ver todos os blocos e o CRUD completo.</p>
          <a href={`/oraldents/${openModule.slug}`} className="btn-primary inline-block mt-4">Ir para {openModule.name}</a>
        </div>
      </div>
    )}
  </>);
}
