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
      await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: slug, favorite: next.includes(slug) }) });
      router.refresh();
    }
  }

  function openModule(m: ModuleDef) {
    router.push(m.href ?? `/oraldents/${m.slug}`);
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
      {MODULES.map((m) => (
        <div
          key={m.slug}
          role="button"
          tabIndex={0}
          onClick={() => openModule(m)}
          onKeyDown={(e) => { if (e.key === "Enter") openModule(m); }}
          className="relative bg-white rounded-xl border border-slate-200 shadow-sm px-3 py-4 flex flex-col items-center gap-2 cursor-pointer hover:bg-blue-50 hover:border-blue-200 transition-colors text-center"
        >
          <button
            onClick={(e) => { e.stopPropagation(); toggleFav(m.slug); }}
            aria-label={`Favoritar módulo: ${m.name}`}
            title={`Favoritar módulo: ${m.name}`}
            className={favorites.includes(m.slug) ? "absolute top-1.5 right-2 text-yellow-500 text-lg leading-none" : "absolute top-1.5 right-2 text-slate-300 text-lg leading-none hover:text-yellow-400"}
          >
            ★
          </button>
          <span className="text-blue-600 inline-flex" aria-hidden="true"><ModuleIcon slug={m.slug} size={26} /></span>
          <span className="text-[13px] leading-tight text-slate-800">
            {m.name}
            {m.beta && <sup className="text-blue-600 font-semibold ml-0.5" style={{ fontSize: 9 }}>Beta</sup>}
          </span>
          {m.newTab && <span className="absolute bottom-1.5 right-2 text-slate-400 text-xs" title="Abre em nova aba" aria-hidden="true">↗</span>}
        </div>
      ))}
    </div>
  );
}
