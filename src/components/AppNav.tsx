"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageCircle } from "lucide-react";
import { MODULES, type ModuleDef } from "@/lib/modules";
import { ModuleIcon } from "@/components/icons";

/** Navegação lateral fixa do ERP: logo, favoritos, módulos por seção e
 *  Central de Atendimento no rodapé. Em telas <1024px vira overlay. */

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

export default function AppNav({ favSlugs, collapsed, mobileOpen, onNavigate }: { favSlugs: string[]; collapsed: boolean; mobileOpen: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const favs = favSlugs.map(bySlug).filter((m) => m.slug !== "__dashboard");

  function isActive(m: ModuleDef): boolean {
    const href = hrefOf(m);
    if (m.slug === "__dashboard") return pathname === "/oraldents/inicio";
    if (pathname === href) return true;
    return pathname.startsWith(`${href}/`);
  }

  function item(m: ModuleDef, key?: string) {
    const active = isActive(m);
    return (
      <li key={key ?? m.slug}>
        <Link
          href={hrefOf(m)}
          onClick={onNavigate}
          title={m.name}
          aria-current={active ? "page" : undefined}
          className={
            collapsed
              ? `flex items-center justify-center w-11 h-11 mx-auto rounded-xl transition-colors ${active ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"}`
              : `flex items-center gap-3 px-3 h-10 rounded-xl text-[15px] transition-colors ${active ? "bg-blue-50 text-blue-700 font-medium" : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"}`
          }
        >
          <span className="shrink-0 inline-flex" aria-hidden="true">
            {m.slug === "__dashboard" ? <LayoutDashboard size={20} strokeWidth={1.8} /> : <ModuleIcon slug={m.slug} size={20} />}
          </span>
          {!collapsed && (
            <>
              <span className="flex-1 truncate">
                {m.name}
                {m.beta && <sup className="text-blue-600 font-semibold ml-1" style={{ fontSize: 10 }}>Beta</sup>}
              </span>
              {m.newTab && <span className="text-slate-400 text-sm" title="Abre em nova aba" aria-hidden="true">↗</span>}
            </>
          )}
        </Link>
      </li>
    );
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-white border-r border-slate-200 transition-all duration-200 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      } lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${collapsed ? "lg:w-[76px] w-[260px]" : "w-[260px]"}`}
    >
      <div className={`flex items-center gap-3 px-5 h-[68px] border-b border-slate-100 shrink-0 ${collapsed ? "lg:px-0 lg:justify-center" : ""}`}>
        <Link href="/oraldents/inicio" onClick={onNavigate} className="flex items-center gap-3 min-w-0" aria-label="Oraldents — Dashboard">
          <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shrink-0">O</span>
          {!collapsed && <span className="text-[22px] font-light text-slate-900 truncate">Oraldents</span>}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Navegação principal">
        {favs.length > 0 && (
          <div>
            {!collapsed && <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Favoritos</div>}
            <ul className="space-y-0.5">{favs.map((m) => item(m))}</ul>
          </div>
        )}
        {SECTIONS.map((s) => (
          <div key={s.label}>
            {!collapsed && <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{s.label}</div>}
            <ul className="space-y-0.5">{s.slugs.map((slug) => item(bySlug(slug)))}</ul>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-100 shrink-0">
        <a
          href="https://centraldofranqueado.com.br/"
          target="_blank"
          rel="noreferrer"
          title="Central de Atendimento"
          className={
            collapsed
              ? "flex items-center justify-center w-11 h-11 mx-auto rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              : "flex items-center gap-3 px-3 h-10 rounded-xl text-[15px] text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          }
        >
          <span className="shrink-0 inline-flex" aria-hidden="true"><MessageCircle size={20} strokeWidth={1.8} /></span>
          {!collapsed && <span className="truncate">Central de Atendimento</span>}
        </a>
      </div>
    </aside>
  );
}
