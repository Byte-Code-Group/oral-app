"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ModuleDef } from "@/lib/modules";

const ICONS: Record<string, string> = {
  clientes: "👥", agenda: "📅", documentos: "📄", convenio: "🤝", financeiro: "💰",
  configuracoes: "⚙️", relatorios: "📊", captacao: "🎯", desempenho: "📈", nps: "⭐",
  bi: "📉", estoque: "📦", nfe: "🧾", "painel-atendimento": "🖥️", crm: "💼", assinaturas: "✍️",
};

export default function HomeGrid({ modules, favs, userId }: { modules: ModuleDef[]; favs: string[]; userId: string | null }) {
  const [favorites, setFavorites] = useState<string[]>(favs);
  const router = useRouter();

  async function toggleFav(slug: string) {
    const next = favorites.includes(slug) ? favorites.filter((f) => f !== slug) : [...favorites, slug];
    setFavorites(next);
    if (userId) await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: slug, favorite: next.includes(slug) }) });
  }

  function openModule(m: ModuleDef) {
    if (m.href) window.open(m.href, "_blank", "noopener");
    else router.push(`/oraldents/${m.slug}`);
  }

  return (<>
    <div className="grid md:grid-cols-2 gap-5 mt-5">
      {modules.map((m) => (
        <div
          key={m.slug}
          role="button"
          tabIndex={0}
          onClick={() => openModule(m)}
          onKeyDown={(e) => { if (e.key === "Enter") openModule(m); }}
          className="bg-white rounded-lg border border-transparent p-5 flex gap-4 cursor-pointer hover:bg-lavender hover:border-primary transition-colors"
          style={{ minHeight: 105 }}
        >
          <div className="w-[35px] h-[35px] flex items-center justify-center text-[30px] leading-none shrink-0 mt-1" aria-hidden="true">{ICONS[m.slug] ?? "▦"}</div>
          <div className="flex-1 min-w-0">
            <h2 className="text-navy font-normal" style={{ fontSize: 20 }}>
              {m.name}
              {m.beta && <sup className="text-magenta font-semibold ml-1" style={{ fontSize: 12 }}>Beta</sup>}
            </h2>
            <p className="text-gray-600 mt-1" style={{ fontSize: 16 }}>{m.desc}</p>
          </div>
          <div className="flex flex-col items-end shrink-0">
            <button
              onClick={(e) => { e.stopPropagation(); toggleFav(m.slug); }}
              aria-label={`Favoritar sessão: ${m.name}`}
              title={`Favoritar sessão: ${m.name}`}
              className={favorites.includes(m.slug) ? "text-yellow-500 text-[25px] leading-none" : "text-gray-300 text-[25px] leading-none"}
            >
              ★
            </button>
            {m.newTab && <span title="Abre em nova aba" className="text-muted text-lg mt-2" aria-hidden="true">↗</span>}
          </div>
        </div>
      ))}
    </div>
    <a
      href="https://centraldofranqueado.com.br/"
      target="_blank"
      rel="noreferrer"
      aria-label="Ajuda — Central de Atendimento"
      title="Ajuda — Central de Atendimento"
      className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-magenta text-white flex items-center justify-center text-2xl font-bold shadow-xl hover:brightness-110"
    >
      ?
    </a>
  </>);
}
