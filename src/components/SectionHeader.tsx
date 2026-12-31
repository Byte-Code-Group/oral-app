"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { CONFIG_TABS, MODULES, RELATORIOS_TABS } from "@/lib/modules";

/**
 * Cabeçalho padrão das telas de módulo: breadcrumb com a trilha real
 * (Dashboard > Módulo > Aba > Bloco, lida da URL), título com
 * pastilha de ícone e subtítulo opcional. Cada nível anterior é
 * clicável e volta para aquele nível; o último é onde você está.
 * "Dashboard" é o nome da tela inicial no menu — mesmo rótulo aqui.
 */
type Crumb = { label: string; href?: string };

function moduleOf(pathname: string) {
  const slug = pathname.split("/").filter(Boolean)[1] ?? "";
  return MODULES.find((m) => m.slug === slug) ?? null;
}

/** Aba exibida mesmo sem ?aba= (Configurações/Relatórios abrem na 1ª). */
function inferredTab(slug: string, aba: string | null, sub: string | null): string | null {
  const tabs = slug === "configuracoes" ? CONFIG_TABS : slug === "relatorios" ? RELATORIOS_TABS : null;
  if (!tabs) return aba;
  if (aba && aba in tabs) return aba;
  if (sub) {
    const found = Object.keys(tabs).find((t) => tabs[t].includes(sub));
    if (found) return found;
  }
  return Object.keys(tabs)[0];
}

function Breadcrumb({ title }: { title: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const mod = moduleOf(pathname);
  const base = mod ? (mod.href ?? `/oraldents/${mod.slug}`) : pathname;
  const sub = params.get("sub");
  const aba = mod ? inferredTab(mod.slug, params.get("aba"), sub) : params.get("aba");

  const crumbs: Crumb[] = [{ label: "Dashboard", href: "/oraldents/inicio" }];
  const moduleLabel = mod?.name ?? title;
  const hasDeeper = Boolean(aba || sub || title !== moduleLabel);
  crumbs.push({ label: moduleLabel, href: hasDeeper ? base : undefined });
  if (aba) {
    crumbs.push({ label: aba, href: sub ? `${base}?aba=${encodeURIComponent(aba)}` : undefined });
  }
  if (sub) {
    crumbs.push({ label: sub });
  } else if (title !== moduleLabel) {
    // Subtela com título próprio (ex.: Boletos dentro do Financeiro).
    crumbs.push({ label: title });
  }

  return (
    <nav aria-label="Você está aqui" className="flex items-center gap-1 flex-wrap text-small text-slate-500">
      {crumbs.map((c, i) => (
        <span key={`${c.label}-${i}`} className="inline-flex items-center gap-1 min-w-0">
          {i > 0 && <ChevronRight size={14} className="text-slate-300 shrink-0" aria-hidden="true" />}
          {c.href ? (
            <Link href={c.href} className="hover:text-blue-600 transition-colors truncate">{c.label}</Link>
          ) : (
            <span aria-current="page" className="text-slate-700 font-medium truncate">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export default function SectionHeader({ title, icon, subtitle }: { title: string; icon?: React.ReactNode; subtitle?: string }) {
  return (
    <div className="mb-6 animate-fade-up">
      <Suspense
        fallback={
          <nav aria-label="Você está aqui" className="flex items-center gap-1 text-small text-slate-500">
            <Link href="/oraldents/inicio" className="hover:text-blue-600 transition-colors">Dashboard</Link>
            <ChevronRight size={14} className="text-slate-300" aria-hidden="true" />
            <span className="text-slate-700 font-medium">{title}</span>
          </nav>
        }
      >
        <Breadcrumb title={title} />
      </Suspense>
      <div className="flex items-center gap-3 mt-3">
        {icon && (
          <span className="icon-tile-solid w-11 h-11 shrink-0" aria-hidden="true">
            <span className="[&>svg]:!text-white flex items-center justify-center">{icon}</span>
          </span>
          )}
        <div className="min-w-0">
          <h1 className="page-title truncate">{title}</h1>
          {subtitle && <p className="text-small text-slate-500 mt-0.5 truncate">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
