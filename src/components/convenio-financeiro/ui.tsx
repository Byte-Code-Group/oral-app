"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Printer } from "lucide-react";
import { SelectBusca } from "@/components/SelectBusca";
import DateInput from "@/components/DateInput";
import MonthInput from "@/components/MonthInput";
import LoadError from "@/components/LoadError";
import { printSheet } from "@/lib/print";
import { maskMoneyBR, moneyToInput, parseMoneyBR } from "@/lib/masks";
import { downloadCsv, fetchAll, type Client } from "./api";

/** Peças de tela compartilhadas por Convênio e Financeiro. */

export function useLoad<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loaderRef.current());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão ao carregar.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload };
}

export function Loading() {
  return (
    <div className="skeleton" aria-label="Carregando">
      {[0, 1, 2].map((i) => <div key={i} className="skeleton-row" />)}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="empty-state">
      <LoadError>{error}</LoadError>
      <button className="btn-ghost mt-3" onClick={onRetry}>Tentar novamente</button>
    </div>
  );
}

/** Vazio honesto: diz o que alimenta a tela, sem número inventado. */
export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-slate-500 bg-slate-50 border border-slate-100 rounded-card px-4 py-3">{children}</p>;
}

export function Kpis({ items }: { items: { label: string; value: string; sub?: string; danger?: boolean }[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      {items.map((k) => (
        <div key={k.label} className="card p-4">
          <div className="kpi-label">{k.label}</div>
          <div className={`kpi-value !text-2xl mt-1 ${k.danger ? "text-red-600" : ""}`}>{k.value}</div>
          {k.sub && <div className="kpi-sub mt-0.5">{k.sub}</div>}
        </div>
      ))}
    </div>
  );
}

const PILL: Record<string, string> = {
  Pago: "pill-success", Ativo: "pill-success", Convertido: "pill-success", Atendido: "pill-success",
  Pendente: "pill-warning", Agendado: "pill-info", Novo: "pill-info",
  Vencido: "pill-danger", Falta: "pill-danger", Inativo: "pill-neutral",
  Cancelado: "pill-neutral", Perdido: "pill-neutral",
};
export function StatusPill({ status }: { status: string }) {
  return <span className={`pill ${PILL[status] || "pill-neutral"}`}>{status || "—"}</span>;
}

export function TextField({ label, value, onChange, placeholder, required }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean;
}) {
  return (
    <label className="field-label">{label}{required ? " *" : ""}
      <input className="input-box mt-1.5" value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function MoneyField({ label, value, onChange, required }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean;
}) {
  return (
    <label className="field-label">{label}{required ? " *" : ""}
      <input className="input-box mt-1.5 tabular-nums" inputMode="numeric" placeholder="R$ 0,00"
        value={value} onChange={(e) => onChange(maskMoneyBR(e.target.value))} />
    </label>
  );
}
export const moneyValue = (v: string) => parseMoneyBR(v);
export const moneyInput = (v: unknown) => moneyToInput(v);

export function DateField({ label, value, onChange, required }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean;
}) {
  return (
    <label className="field-label">{label}{required ? " *" : ""}
      <span className="block mt-1.5"><DateInput value={value} onChange={onChange} label={label} /></span>
    </label>
  );
}

export function SelectField({ label, value, onChange, options, allowCustom, required, placeholder }: {
  label: string; value: string; onChange: (v: string) => void;
  options: (string | { value: string; label: string; sub?: string })[];
  allowCustom?: boolean; required?: boolean; placeholder?: string;
}) {
  const values = options.map((o) => (typeof o === "string" ? o : o.value));
  return (
    <label className="field-label">{label}{required ? " *" : ""}
      <SelectBusca className="input-box mt-1.5" aria-label={label} value={value} allowCustom={allowCustom}
        onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder || "Selecione"}</option>
        {value && !values.includes(value) && <option value={value}>{value}</option>}
        {options.map((o) => typeof o === "string"
          ? <option key={o} value={o}>{o}</option>
          : o.sub
            ? <optgroup key={o.value} label={o.sub}><option value={o.value}>{o.label}</option></optgroup>
            : <option key={o.value} value={o.value}>{o.label}</option>)}
      </SelectBusca>
    </label>
  );
}

/** Seletor de cliente da lista real (com telefone de apoio). */
export function ClientField({ label = "Cliente", value, onChange, required, allowCustom = true }: {
  label?: string; value: string; onChange: (v: string) => void; required?: boolean; allowCustom?: boolean;
}) {
  const { data } = useLoad(() => fetchAll<Client>("clients"));
  const clients = data || [];
  return (
    <SelectField label={label} value={value} onChange={onChange} required={required} allowCustom={allowCustom}
      placeholder={data ? "Buscar cliente..." : "Carregando clientes..."}
      options={clients.map((c) => ({ value: c.name, label: c.name, sub: c.phone || c.agreement || undefined }))} />
  );
}

/** Filtro de mês (mm/aaaa) usado nos relatórios e mensalidades. */
export function MonthFilter({ value, onChange, label = "Mês" }: {
  value: string; onChange: (v: string) => void; label?: string;
}) {
  return (
    <label className="field-label">{label}
      <span className="block mt-1.5"><MonthInput value={value} onChange={onChange} label={label} /></span>
    </label>
  );
}

/** Botões Imprimir (folha formatada) e CSV de um relatório. */
export function ReportActions({ title, sheetRef, csvName, headers, rows }: {
  title: string;
  sheetRef: React.RefObject<HTMLDivElement | null>;
  csvName: string; headers: string[]; rows: (string | number)[][];
}) {
  return (
    <div className="flex gap-2 no-print">
      <button className="btn-ghost" onClick={() => printSheet(sheetRef.current, title)}>
        <Printer size={15} />Imprimir
      </button>
      <button className="btn-ghost" onClick={() => downloadCsv(csvName, headers, rows)}>
        <Download size={15} />CSV
      </button>
    </div>
  );
}

/** Cabeçalho da folha imprimível do relatório. */
export function SheetHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="flex items-center gap-3 pb-4 border-b-2 border-[var(--brand)] mb-4">
      <span className="logo w-10 h-10 rounded-[10px] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-lg">O</span>
      <span>
        <span className="block font-bold text-slate-900">Oraldents</span>
        <span className="block text-xs text-slate-500">{subtitle}</span>
      </span>
      <span className="ml-auto text-right">
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">Gerado em {new Date().toLocaleString("pt-BR")}</span>
      </span>
    </header>
  );
}

/** Gráfico de barras simples em CSS (valores reais, escala pelo maior). */
export function Bars({ items, format }: {
  items: { label: string; value: number }[];
  format: (v: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="grid grid-cols-[150px_1fr_110px] items-center gap-3 text-sm">
          <span className="text-slate-600 truncate" title={i.label}>{i.label}</span>
          <span className="h-4 rounded bg-slate-100 overflow-hidden">
            <span className="block h-full rounded bg-[var(--brand)]" style={{ width: `${Math.max(2, (Math.abs(i.value) / max) * 100)}%` }} />
          </span>
          <span className="text-right font-semibold text-slate-900 tabular-nums">{format(i.value)}</span>
        </div>
      ))}
    </div>
  );
}
