"use client";
import { useCallback, useEffect, useState } from "react";
import { SelectBusca } from "@/components/SelectBusca";
import LoadError from "@/components/LoadError";
import { maskMoneyBR, moneyToInput, parseMoneyBR } from "@/lib/masks";
import { fetchAll, str, type Row } from "./api";

/** Carrega linhas de um modelo (todas as páginas) e recarrega ao trocar de unidade. */
export function useRows(model: string, params: Record<string, string> = {}, deps: unknown[] = []) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify(params);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchAll(model, JSON.parse(key)));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar.");
      setRows([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, key, ...deps]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onUnit = () => load();
    window.addEventListener("oral:unit-changed", onUnit);
    return () => window.removeEventListener("oral:unit-changed", onUnit);
  }, [load]);
  return { rows, setRows, loading, error, reload: load };
}

/** Aviso honesto no topo do bloco: o que ele faz de verdade e o limite. */
export function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-slate-500 mb-4">{children}</p>;
}

export function LoadingOrError({ loading, error, reload }: { loading: boolean; error: string | null; reload: () => void }) {
  if (loading) return <div className="skeleton" aria-label="Carregando">{[0, 1, 2].map((i) => <div key={i} className="skeleton-row" />)}</div>;
  if (error) return (
    <div className="empty-state">
      <LoadError>{error}</LoadError>
      <button className="btn-ghost mt-3" onClick={reload}>Tentar novamente</button>
    </div>
  );
  return null;
}

export type PickOption = { value: string; label: string; sub?: string };

/** Seletor com busca (combobox do sistema) a partir de opções prontas. */
export function Pick({ label, value, onChange, options, placeholder, allowCustom, required }: {
  label: string; value: string; onChange: (v: string) => void; options: PickOption[];
  placeholder?: string; allowCustom?: boolean; required?: boolean;
}) {
  const seen = new Set<string>();
  const opts = options.filter((o) => o.value && !seen.has(o.value) && seen.add(o.value));
  return (
    <SelectBusca className="input-box mt-1.5" aria-label={label} value={value} required={required} allowCustom={allowCustom}
      onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder ?? "Selecione..."}</option>
      {value && !opts.some((o) => o.value === value) && <option value={value}>{value}</option>}
      {opts.map((o) => o.sub
        ? <optgroup key={o.value} label={o.sub}><option value={o.value}>{o.label}</option></optgroup>
        : <option key={o.value} value={o.value}>{o.label}</option>)}
    </SelectBusca>
  );
}

/** Opções de um cadastro: valor = id ou nome, apoio = campo secundário. */
export function rowOptions(rows: Row[], by: "id" | "name" = "id", subKey?: string, labelKey = "name"): PickOption[] {
  return rows
    .map((r) => ({
      value: by === "id" ? r.id : str(r[labelKey]),
      label: str(r[labelKey]),
      sub: subKey ? str(r[subKey]) || undefined : undefined,
    }))
    .filter((o) => o.label)
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function Field({ label, required, children, hint }: { label: string; required?: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <label className="field-label">{label}{required && <span className="text-red-600"> *</span>}
      {children}
      {hint && <span className="block text-xs text-slate-500 mt-1 font-normal">{hint}</span>}
    </label>
  );
}

export function TextInput({ value, onChange, placeholder, required, type }: {
  value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; type?: string;
}) {
  return <input className="input-box mt-1.5" type={type ?? "text"} value={value} required={required}
    placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

/** Dinheiro com máscara em centavos (mesmo padrão do resto do sistema). */
export function MoneyInput({ value, onChange, required }: { value: string; onChange: (v: string) => void; required?: boolean }) {
  return <input className="input-box mt-1.5 tabular-nums" inputMode="decimal" placeholder="R$ 0,00" required={required}
    value={value} onChange={(e) => onChange(maskMoneyBR(e.target.value))} />;
}
export const moneyText = (v: unknown) => moneyToInput(v);
export const moneyValue = (text: string): number | null => {
  if (!text.trim()) return null;
  const n = parseMoneyBR(text);
  return Number.isNaN(n) ? null : n;
};

/** Percentual digitado com vírgula (ex.: 2,5) — guarda número de verdade. */
export function PercentInput({ value, onChange, required }: { value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <span className="relative block mt-1.5">
      <input className="input-box tabular-nums pr-8" inputMode="decimal" placeholder="0,00" required={required}
        value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))} />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
    </span>
  );
}
export const percentText = (v: unknown): string => {
  if (v === null || v === undefined || v === "") return "";
  return String(v).replace(".", ",");
};
export const percentValue = (text: string): number | null => {
  if (!text.trim()) return null;
  const n = Number(text.replace(/\./g, "").replace(",", "."));
  return Number.isNaN(n) ? null : n;
};

export function StatusPill({ status }: { status: string }) {
  const cls = /assinado|emitida|ativo|enviado|pago|aplicado|conclu/i.test(status) ? "pill-success"
    : /cancel|bloqueado|inativo|vencido/i.test(status) ? "pill-danger"
    : /pendente|programado|aguardando/i.test(status) ? "pill-warning" : "pill-neutral";
  return <span className={`pill ${cls}`}>{status || "—"}</span>;
}

/** Cabeçalho de folha imprimível (mesmo padrão de Documentos/Relatórios). */
export function SheetHeader({ unitName, right }: { unitName: string; right?: React.ReactNode }) {
  return (
    <header className="flex items-center gap-3 pb-5 border-b-2 border-[var(--brand)]">
      <span className="logo w-10 h-10 rounded-[10px] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-lg">O</span>
      <span>
        <span className="block font-bold text-slate-900 leading-tight">Oraldents</span>
        <span className="block text-xs text-slate-500">{unitName || "Gestão odontológica"}</span>
      </span>
      {right && <span className="ml-auto text-right print-meta">{right}</span>}
    </header>
  );
}
