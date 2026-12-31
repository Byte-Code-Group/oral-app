"use client";
/** Peças visuais compartilhadas das telas internas (BI/NPS/Painel),
 *  no padrão azul/branco do ERP. */
import { Printer } from "lucide-react";
import { printSheet } from "@/lib/print";

export function Loading({ label = "Carregando" }: { label?: string }) {
  return (
    <div className="skeleton" aria-label={label}>
      <div className="skeleton-row" /><div className="skeleton-row" /><div className="skeleton-row" />
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="card empty-state p-8 text-center text-sm text-slate-500">{children}</div>;
}

export function Kpi({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <p className="kpi-label">{label}</p>
      <p className="kpi-value mt-1">{value}</p>
      {sub && <p className="kpi-sub mt-1">{sub}</p>}
    </div>
  );
}

/** Barra de progresso 0–100 (valor acima de 100 enche a barra). */
export function Bar({ pct, tone }: { pct: number | null; tone?: string }) {
  const width = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  const color = tone ?? (pct === null ? "#cbd5e1" : pct >= 100 ? "#059669" : pct >= 70 ? "#2563eb" : pct >= 40 ? "#d97706" : "#dc2626");
  return (
    <span className="block h-2 rounded-full bg-slate-100 overflow-hidden" role="img" aria-label={pct === null ? "Sem valor" : `${Math.round(pct)}%`}>
      <span className="block h-full rounded-full transition-all" style={{ width: `${width}%`, background: color }} />
    </span>
  );
}

export function Campo({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`field-label ${className}`}>
      {label}
      <span className="block mt-1.5 font-normal">{children}</span>
    </label>
  );
}

export function Tabs<T extends string>({ tabs, active, onChange, label }: {
  tabs: readonly T[]; active: T; onChange: (t: T) => void; label: string;
}) {
  return (
    <div className="tab-group flex-wrap" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t} role="tab" aria-selected={active === t}
          className={`tab-pill ${active === t ? "active" : ""}`} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}

export function PrintButton({ sheetRef, title }: { sheetRef: React.RefObject<HTMLElement | null>; title: string }) {
  return (
    <button type="button" className="btn-ghost" onClick={() => printSheet(sheetRef.current, title)}>
      <Printer size={15} aria-hidden="true" />Imprimir
    </button>
  );
}

/** Cabeçalho da folha de impressão (some na tela, aparece no papel
 *  dentro da .print-area via printSheet). */
export function SheetHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <header className="hidden print:flex items-center gap-3 pb-4 mb-4 border-b-2 border-blue-700">
      <span className="logo w-10 h-10 rounded-[10px] bg-blue-700 text-white flex items-center justify-center font-bold text-lg">O</span>
      <span>
        <span className="block font-bold text-slate-900">Oraldents</span>
        <span className="block text-xs text-slate-500">{sub}</span>
      </span>
      <span className="ml-auto text-right text-xs text-slate-500">
        <span className="block font-semibold text-slate-700">{title}</span>
        Gerado em {new Date().toLocaleString("pt-BR")}
      </span>
    </header>
  );
}
