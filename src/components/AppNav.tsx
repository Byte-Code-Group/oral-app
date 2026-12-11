"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutDashboard, MessageCircle, Search } from "lucide-react";
import { MODULES, MODULE_SUBS, type ModuleDef } from "@/lib/modules";
import { BlockIcon, ModuleIcon } from "@/components/icons";

/** Barra lateral sempre visível no desktop: logo, filtro do menu,
 *  favoritos e módulos por seção. Seções e módulos são expansíveis
 *  (acordeão suave); o módulo aberto mostra suas subabas, que levam
 *  direto ao bloco (?sub=) ou à aba (?aba=) da página. No celular a
 *  nav vira gaveta; no desktop o hamburger recolhe para uma faixa
 *  só de ícones. A abertura das seções/módulos fica salva no navegador. */

const SECTIONS: { label: string; slugs: string[] }[] = [
  { label: "Principal", slugs: ["__dashboard", "agenda", "clientes"] },
  { label: "Gestão", slugs: ["financeiro", "documentos", "convenio", "relatorios", "estoque"] },
  { label: "Inteligência", slugs: ["desempenho", "nps", "bi", "captacao", "crm"] },
  { label: "Sistema", slugs: ["configuracoes", "nfe", "painel-atendimento", "assinaturas"] },
];

const DASHBOARD: ModuleDef = { slug: "__dashboard", name: "Dashboard", desc: "Visão geral da clínica.", href: "/oraldents/inicio" };

function hrefOf(m: ModuleDef): string {
  return m.href ?? `/oraldents/${m.slug}`;
}

function bySlug(slug: string): ModuleDef {
  if (slug === "__dashboard") return DASHBOARD;
  return MODULES.find((m) => m.slug === slug) ?? { slug, name: slug, desc: "" };
}

function sectionOf(slug: string): string {
  return SECTIONS.find((s) => s.slugs.includes(slug))?.label ?? "Principal";
}

function loadStored(key: string, fallback: string[]): string[] {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as string[];
  } catch { /* ignora */ }
  return fallback;
}

export default function AppNav({ favSlugs, collapsed, mobileOpen, onNavigate }: { favSlugs: string[]; collapsed: boolean; mobileOpen: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const favs = favSlugs.map(bySlug).filter((m) => m.slug !== "__dashboard");

  const activeSlug = useMemo(() => {
    if (pathname === "/oraldents/inicio") return "__dashboard";
    const hit = [...MODULES, DASHBOARD].find((m) => {
      const href = hrefOf(m);
      return pathname === href || pathname.startsWith(`${href}/`);
    });
    return hit?.slug ?? null;
  }, [pathname]);

  const [filter, setFilter] = useState("");
  const [openSections, setOpenSections] = useState<string[]>(() =>
    loadStored("oral-nav-sections", ["Principal", "Favoritos", sectionOf(activeSlug ?? "__dashboard")]),
  );
  const [openModules, setOpenModules] = useState<string[]>(() =>
    loadStored("oral-nav-modules", activeSlug && activeSlug !== "__dashboard" ? [activeSlug] : []),
  );
  const [activeSub, setActiveSub] = useState<string | null>(null);

  // Subaba ativa vem da URL (?sub= / ?aba=), lida a cada navegação
  // (troca de rota ou voltar/avançar do navegador).
  useEffect(() => {
    const sync = () => {
      const p = new URLSearchParams(window.location.search);
      setActiveSub(p.get("sub") ?? p.get("aba"));
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [pathname]);

  // Garante a seção do módulo atual sempre aberta.
  useEffect(() => {
    if (!activeSlug) return;
    const section = sectionOf(activeSlug);
    setOpenSections((prev) => (prev.includes(section) ? prev : [...prev, section]));
    if (activeSlug !== "__dashboard") {
      setOpenModules((prev) => (prev.includes(activeSlug) ? prev : [...prev, activeSlug]));
    }
  }, [activeSlug]);

  useEffect(() => {
    try { window.localStorage.setItem("oral-nav-sections", JSON.stringify(openSections)); } catch { /* ignora */ }
  }, [openSections]);
  useEffect(() => {
    try { window.localStorage.setItem("oral-nav-modules", JSON.stringify(openModules)); } catch { /* ignora */ }
  }, [openModules]);

  const q = filter.trim().toLowerCase();
  const matches = (m: ModuleDef) =>
    q === "" ||
    m.name.toLowerCase().includes(q) ||
    m.desc.toLowerCase().includes(q) ||
    (MODULE_SUBS[m.slug] ?? []).some((s) => s.label.toLowerCase().includes(q));

  function toggleSection(label: string) {
    setOpenSections((prev) => (prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]));
  }
  function toggleModule(slug: string) {
    setOpenModules((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }

  function moduleRow(m: ModuleDef) {
    const active = m.slug === activeSlug;
    const subs = MODULE_SUBS[m.slug] ?? [];
    const expanded = openModules.includes(m.slug) && !collapsed;
    const showSubs = subs.length > 0 && (q !== "" ? subs.some((s) => s.label.toLowerCase().includes(q)) : true);
    return (
      <li key={m.slug}>
        <div
          className={`group relative flex items-center rounded-xl transition-all duration-200 ${
            active ? "bg-blue-50" : "hover:bg-slate-100/80"
          } ${collapsed ? "justify-center" : ""}`}
        >
          {active && !collapsed && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-blue-600" aria-hidden="true" />}
          <Link
            href={hrefOf(m)}
            onClick={onNavigate}
            title={m.name}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-1 items-center gap-3 px-3 h-11 rounded-xl text-[14.5px] ${
              active ? "text-blue-700 font-semibold" : "text-slate-600 group-hover:text-slate-900"
            } ${collapsed ? "flex-none px-0 w-11 justify-center" : ""}`}
          >
            <span
              className={`shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
                active ? "bg-blue-600 text-white shadow-[0_2px_8px_rgba(37,99,235,0.4)]" : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-blue-600"
              }`}
              aria-hidden="true"
            >
              {m.slug === "__dashboard" ? <LayoutDashboard size={17} strokeWidth={2} /> : <ModuleIcon slug={m.slug} size={17} />}
            </span>
            {!collapsed && (
              <span className="flex-1 truncate">
                {m.name}
                {m.beta && <sup className="text-blue-600 font-semibold ml-1" style={{ fontSize: 10 }}>Beta</sup>}
              </span>
            )}
          </Link>
          {!collapsed && subs.length > 0 && (
            <button
              onClick={() => toggleModule(m.slug)}
              aria-label={expanded ? `Recolher ${m.name}` : `Expandir ${m.name}`}
              aria-expanded={expanded}
              title={expanded ? "Recolher subabas" : "Expandir subabas"}
              className="btn-icon !w-7 !h-7 mr-1.5 shrink-0 text-slate-400 hover:text-blue-600"
            >
              <ChevronDown size={16} className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>
        {!collapsed && subs.length > 0 && showSubs && (
          <div className={`accordion ${expanded || q !== "" ? "open" : ""}`}>
            <div>
              <ul className="ml-[26px] mt-0.5 mb-1.5 space-y-0.5 border-l border-slate-200 pl-2">
                {subs
                  .filter((s) => q === "" || s.label.toLowerCase().includes(q))
                  .map((s) => {
                    const subActive = activeSub === s.label && m.slug === activeSlug;
                    return (
                      <li key={s.label}>
                        <Link
                          href={`${hrefOf(m)}?${s.kind}=${encodeURIComponent(s.label)}`}
                          onClick={() => { setActiveSub(s.label); onNavigate(); }}
                          aria-current={subActive ? "true" : undefined}
                          className={`flex items-center gap-2 px-2.5 h-8 rounded-lg text-[13px] transition-colors ${
                            subActive ? "bg-blue-600 text-white font-medium shadow-[0_2px_8px_rgba(37,99,235,0.35)]" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          }`}
                        >
                          <span className="shrink-0 inline-flex" aria-hidden="true"><BlockIcon name={s.label} size={14} /></span>
                          <span className="truncate">{s.label}</span>
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </div>
          </div>
        )}
      </li>
    );
  }

  function sectionBlock(label: string, slugs: string[], title?: string) {
    const items = slugs.map(bySlug).filter(matches);
    if (items.length === 0) return null;
    const open = q !== "" || openSections.includes(label);
    return (
      <div key={label}>
        {!collapsed && (
          <button
            onClick={() => toggleSection(label)}
            aria-expanded={open}
            className="w-full flex items-center gap-1 px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors"
          >
            <span className="flex-1 text-left">{title ?? label}</span>
            {items.length > 0 && <span className="text-[10px] font-medium bg-slate-100 text-slate-500 rounded-full px-1.5 py-0.5">{items.length}</span>}
            <ChevronDown size={13} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
          </button>
        )}
        <div className={`accordion ${open || collapsed ? "open" : ""}`}>
          <div>
            <ul className="space-y-0.5">{items.map((m) => moduleRow(m))}</ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-white/95 backdrop-blur border-r border-slate-200 shadow-[4px_0_24px_rgba(15,23,42,0.04)] transition-all duration-300 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      } lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${collapsed ? "lg:w-[76px] w-[272px]" : "w-[272px]"}`}
    >
      <div className={`flex items-center gap-3 px-4 h-[68px] border-b border-slate-100 shrink-0 ${collapsed ? "lg:px-0 lg:justify-center" : ""}`}>
        <Link href="/oraldents/inicio" onClick={onNavigate} className="flex items-center gap-3 min-w-0" aria-label="Oraldents — Dashboard">
          <span className="icon-tile-solid w-10 h-10 !rounded-xl font-bold text-xl shrink-0">O</span>
          {!collapsed && (
            <span className="min-w-0 leading-none">
              <span className="block text-[20px] font-semibold text-slate-900 truncate">Oraldents</span>
              <span className="block text-[11px] text-slate-400 mt-1 truncate">Gestão odontológica</span>
            </span>
          )}
        </Link>
      </div>

      {!collapsed && (
        <div className="px-3 pt-3 shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtrar menu..."
              aria-label="Filtrar menu"
              className="w-full h-9 rounded-xl pl-9 pr-8 text-[13px] bg-slate-100 text-slate-800 placeholder-slate-400 outline-none border border-transparent focus:bg-white focus:border-blue-500 transition-colors"
            />
            {filter && (
              <button onClick={() => setFilter("")} aria-label="Limpar filtro do menu" className="absolute right-2 top-1/2 -translate-y-1/2 btn-icon !w-6 !h-6 text-slate-400">×</button>
            )}
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4" aria-label="Navegação principal">
        {favs.length > 0 && sectionBlock("Favoritos", favs.map((m) => m.slug), "Favoritos")}
        {SECTIONS.map((s) => sectionBlock(s.label, s.slugs))}
        {q !== "" && SECTIONS.every((s) => s.slugs.map(bySlug).filter(matches).length === 0) && favs.filter(matches).length === 0 && (
          <p className="px-3 py-4 text-[13px] text-slate-500 text-center">Nenhum módulo encontrado para “{filter}”.</p>
        )}
      </nav>

      <div className="p-3 border-t border-slate-100 shrink-0">
        <a
          href="https://centraldofranqueado.com.br/"
          target="_blank"
          rel="noreferrer"
          title="Central de Atendimento"
          className={
            collapsed
              ? "flex items-center justify-center w-11 h-11 mx-auto rounded-xl text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition-colors"
              : "flex items-center gap-3 px-3 h-11 rounded-xl text-[14.5px] text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
          }
        >
          <span className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-500" aria-hidden="true"><MessageCircle size={17} strokeWidth={2} /></span>
          {!collapsed && <span className="truncate">Central de Atendimento</span>}
        </a>
        {!collapsed && <p className="text-center text-[11px] text-slate-400 mt-2">Oraldents · v0.1.0</p>}
      </div>
    </aside>
  );
}
