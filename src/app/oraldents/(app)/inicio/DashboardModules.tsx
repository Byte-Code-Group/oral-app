"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MODULES, type ModuleDef } from "@/lib/modules";
import { ModuleIcon } from "@/components/icons";

/** Grade compacta de módulos do dashboard: ícone, nome e estrela para
 *  favoritar (mesma API /api/favorites da nav). */
export default function DashboardModules({ favs, userId }: { favs: string[]; userId: string | null }) {
  const [favorites, setFavorites] = useState<string[]>(favs);
  const router = useRouter();

  async function toggleFav(slug: string) {
    const next = favorites.includes(slug) ? favorites.filter((f) => f !== slug) : [...favorites, slug];
    setFavorites(next);
    if (userId) {
      try {
        const r = await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: slug, favorite: next.includes(slug) }) });
        if (!r.ok) throw new Error("fav");
      } catch {
        setFavorites(favorites);
        return;
      }
      router.refresh();
    }
  }

  function openModule(m: ModuleDef) {
    router.push(m.href ?? `/oraldents/${m.slug}`);
  }

  return (
    <div className="stagger grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
      {MODULES.map((m) => (
        <div
          key={m.slug}
          role="button"
          tabIndex={0}
          onClick={() => openModule(m)}
          onKeyDown={(e) => { if (e.key === "Enter") openModule(m); }}
          className="card card-hover relative px-3 py-4 flex flex-col items-center gap-2.5 cursor-pointer text-center"
        >
          <button
            onClick={(e) => { e.stopPropagation(); toggleFav(m.slug); }}
            aria-label={`Favoritar módulo: ${m.name}`}
            title={`Favoritar módulo: ${m.name}`}
            className={favorites.includes(m.slug) ? "absolute top-1.5 right-2 text-yellow-500 text-lg leading-none transition-transform hover:scale-125" : "absolute top-1.5 right-2 text-slate-300 text-lg leading-none hover:text-yellow-400 transition-transform hover:scale-125"}
          >
            ★
          </button>
          <span className="icon-tile w-11 h-11" aria-hidden="true"><ModuleIcon slug={m.slug} size={22} /></span>
          <span className="text-[13px] leading-tight text-slate-800 font-medium">
            {m.name}
            {m.beta && <sup className="text-blue-600 font-semibold ml-0.5" style={{ fontSize: 9 }}>Beta</sup>}
          </span>
          {m.newTab && <span className="absolute bottom-1.5 right-2 text-slate-400 text-xs" title="Abre em nova aba" aria-hidden="true">↗</span>}
        </div>
      ))}
    </div>
  );
}
