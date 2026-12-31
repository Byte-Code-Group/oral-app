
"use client";
import { useEffect, useState } from "react";
import { Pencil, Trash2, Plus, Check } from "lucide-react";
import { fmtCell, isMoneyField } from "@/lib/utils";
import {
  fmtTime24, isCompleteCep, isCompleteCnpj, isCompleteCpf, isCompleteCpfCnpj, isCompletePhone,
  isValidTime24, maskCep, maskCnpj, maskCpf, maskCpfCnpj, maskCro, maskIntegerBR, maskMoneyBR,
  maskPhone, moneyToInput, normalizeTime24, parseIntegerBR, parseMoneyBR,
} from "@/lib/masks";
import FilterBar from "./FilterBar";
import Drawer from "./Drawer";
import Pagination from "./Pagination";
import ConfirmDialog from "./ConfirmDialog";
import { toast } from "@/lib/toast";
import LoadError from "@/components/LoadError";
import DateInput from "./DateInput";
import { SelectBusca } from "./SelectBusca";
import { SELECT_DEFAULTS, SELECT_OPTIONS, type SelectOption } from "@/lib/options";
import TimeInput from "./TimeInput";
import { useSort } from "./useSort";
export type Col = { key: string; label: string };
/** Campos obrigatórios no banco (prisma/schema.prisma) por modelo: a tela
 *  marca com * e o navegador barra antes de chegar no servidor. */
const REQUIRED: Record<string, string[]> = {
  units: ["name"], users: ["username", "displayName"], specialties: ["name"], professionals: ["name"],
  chairs: ["name"], clients: ["name"], procedures: ["name"], priceTables: ["name", "procedureName"],
  packages: ["name"], evaluations: ["name", "type"], appointments: ["date", "time"], agreements: ["name"],
  leads: ["name"], financialAccounts: ["name", "kind"], financialTransactions: ["kind", "description", "amount"],
  installments: ["description", "totalValue", "remainingValue"], suppliers: ["name"], manufacturers: ["name"],
  stockSections: ["code", "name"], stockProducts: ["code", "name"], stockMovements: ["productName", "kind", "quantity"],
  documents: ["title", "kind"], documentTemplates: ["name", "kind"], digitalSignatures: ["documentTitle"],
  messageTemplates: ["name", "content"], smsCampaigns: ["name"], invoices: ["number", "clientName"],
};
/** Campo tipo "units": caixas de seleção; o valor é a lista de ids separada por vírgula. */
function UnitChecks({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [units, setUnits] = useState<{ id: string; name: string }[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("/api/crud/units?take=500")
      .then(async (r) => { if (!r.ok) throw new Error("units"); setUnits((await r.json()).rows); })
      .catch(() => setFailed(true));
  }, []);
  const ids = value.split(",").filter(Boolean);
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      {failed && <LoadError>Não foi possível carregar as unidades. Feche e abra de novo para alterar.</LoadError>}
      {units.map((u) => (
        <label key={u.id} className="flex items-center gap-2 py-1.5 text-sm text-slate-700">
          <input type="checkbox" checked={ids.includes(u.id)} onChange={(e) => onChange((e.target.checked ? [...ids, u.id] : ids.filter((x) => x !== u.id)).join(","))} />
          {u.name}
        </label>
      ))}
      <p className="text-xs text-slate-500 mt-1">Sem nenhuma marcada, o usuário não acessa dados de unidade. Administradores acessam todas.</p>
    </fieldset>
  );
}
/**
 * Máscara de digitação do campo, deduzida da chave/rótulo (ou do type
 * explícito): CPF/CNPJ, telefone, CEP, CRO, hora 24h, dinheiro e inteiro
 * ganham a pontuação enquanto digita em qualquer bloco que use esta tabela
 * — fornecedor, lead, prestador, agenda, financeiro, estoque...
 */
type MaskKind = "cpfCnpj" | "cnpj" | "cpf" | "phone" | "cep" | "cro" | "time" | "money" | "integer" | "email";
function maskKind(f: { key: string; label: string; type?: string }): MaskKind | null {
  if (f.type && ["cpfCnpj", "cnpj", "cpf", "phone", "cep", "cro", "time", "money"].includes(f.type)) return f.type as MaskKind;
  const k = f.key.toLowerCase();
  const l = f.label.toLowerCase();
  if (k === "cpfcnpj" || l.includes("cpf / cnpj")) return "cpfCnpj";
  if (k === "cnpj" || l === "cnpj") return "cnpj";
  if (k.endsWith("cpf") || l === "cpf") return "cpf";
  if (k.includes("phone") || l.includes("telefone")) return "phone";
  if (k.endsWith("cep") || l === "cep") return "cep";
  if (k === "cro" || l === "cro") return "cro";
  if (k === "time" || l === "hora") return "time";
  if (k === "email" || l === "e-mail") return "email";
  if (f.type === "number") return isMoneyField(f.key, f.label) ? "money" : "integer";
  return null;
}
const MASK: Record<Exclude<MaskKind, "email">, (v: string) => string> = {
  cpfCnpj: maskCpfCnpj, cnpj: maskCnpj, cpf: maskCpf, phone: maskPhone, cep: maskCep,
  cro: maskCro, time: fmtTime24, money: maskMoneyBR, integer: maskIntegerBR,
};
const MASK_PLACEHOLDER: Partial<Record<MaskKind, string>> = {
  cpfCnpj: "000.000.000-00", cnpj: "00.000.000/0001-00", cpf: "000.000.000-00",
  phone: "(00) 00000-0000", cep: "00000-000", cro: "MG-000000", money: "R$ 0,00",
};
export type CrudField = { key: string; label: string; type?: string; options?: SelectOption[]; allowCustom?: boolean };
type SourceCfg = { model: string; sub?: string[]; tag?: string };
/**
 * Campo que aponta para outro cadastro vira seletor com busca na lista
 * real (cliente com telefone embaixo, fornecedor, procedimento, produto),
 * em vez de digitar o nome de cabeça e errar a grafia. Pagador/assinante
 * aceitam texto livre também: nem sempre estão cadastrados.
 */
const RELATION_SOURCE: Record<string, { sources: SourceCfg[]; allowCustom?: boolean }> = {
  clientName: { sources: [{ model: "clients", sub: ["phone"] }] },
  supplierName: { sources: [{ model: "suppliers", sub: ["phone", "cnpj"] }] },
  procedureName: { sources: [{ model: "procedures", sub: ["category"] }] },
  productName: { sources: [{ model: "stockProducts", sub: ["code"] }] },
  payerPayee: { sources: [{ model: "clients", sub: ["phone"], tag: "Cliente" }, { model: "suppliers", sub: ["phone", "cnpj"], tag: "Fornecedor" }], allowCustom: true },
  signerName: { sources: [{ model: "clients", sub: ["phone"], tag: "Cliente" }, { model: "professionals", sub: ["cro"], tag: "Prestador" }], allowCustom: true },
  documentTitle: { sources: [{ model: "documents", sub: ["kind"] }], allowCustom: true },
};
/** Categoria: seletor com as categorias já em uso + texto livre p/ nova. */
const CATEGORY_DEFAULTS: Record<string, string[]> = {
  procedures: ["Clínica Geral", "Ortodontia", "Implantodontia", "Prótese", "Endodontia", "Periodontia", "Cirurgia", "Odontopediatria"],
  stockProducts: ["Material", "Descartável", "Medicamento", "Equipamento", "Limpeza"],
};
type Choice = { value: string; label?: string; sub?: string };
/** Busca todas as páginas (500 por vez) de um cadastro, ordenado por nome. */
async function fetchRows(model: string): Promise<Record<string, unknown>[]> {
  const labelKey = model === "documents" ? "title" : "name";
  const page = async (n: number) => {
    const r = await fetch(`/api/crud/${model}?take=500&page=${n}&sort=${labelKey}&dir=asc`);
    if (!r.ok) throw new Error(model);
    return r.json() as Promise<{ rows: Record<string, unknown>[]; total: number }>;
  };
  const first = await page(1);
  const pages = Math.min(10, Math.ceil((first.total || 0) / 500));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
  return [first, ...rest].flatMap((j) => j.rows);
}
async function fetchChoices(cfg: SourceCfg): Promise<Choice[]> {
  const labelKey = cfg.model === "documents" ? "title" : "name";
  const rows = await fetchRows(cfg.model);
  return rows.flatMap((row) => {
    const value = String(row[labelKey] ?? "").trim();
    if (!value) return [];
    const sub = [cfg.tag, ...(cfg.sub ?? []).map((k) => String(row[k] ?? "").trim()).filter(Boolean)].filter(Boolean).join(" · ");
    return [{ value, sub: sub || undefined }];
  });
}
/** Seletor com busca (combobox) no lugar do texto livre. */
function ChoiceSelect({ label, value, onChange, required, choices, allowCustom, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean;
  choices: Choice[]; allowCustom?: boolean; placeholder?: string;
}) {
  const seen = new Set<string>();
  const opts = choices.filter((c) => c.value && !seen.has(c.value) && seen.add(c.value));
  return (
    <SelectBusca className="input-box mt-1.5" aria-label={label} value={value} required={required} allowCustom={allowCustom}
      onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder ?? "Selecione..."}</option>
      {value && !opts.some((o) => o.value === value) && <option value={value}>{value}</option>}
      {opts.map((o) => o.sub
        ? <optgroup key={o.value} label={o.sub}><option value={o.value}>{o.label ?? o.value}</option></optgroup>
        : <option key={o.value} value={o.value}>{o.label ?? o.value}</option>)}
    </SelectBusca>
  );
}
/** Seletor cuja lista vem de outro cadastro (ou das categorias em uso). */
function RelationSelect({ model, field, label, value, onChange, required }: {
  model: string; field: CrudField; label: string; value: string; onChange: (v: string) => void; required?: boolean;
}) {
  const [choices, setChoices] = useState<Choice[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = async (): Promise<Choice[]> => {
      if (field.key === "category") {
        const rows = await fetchRows(model);
        const cats = [...new Set(rows.map((row) => String(row.category ?? "").trim()).filter(Boolean))];
        return [...new Set([...(CATEGORY_DEFAULTS[model] ?? []), ...cats])].sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v }));
      }
      const rel = RELATION_SOURCE[field.key];
      const lists = await Promise.all(rel.sources.map(fetchChoices));
      return lists.flat().sort((a, b) => a.value.localeCompare(b.value));
    };
    load().then((c) => { if (alive) setChoices(c); }).catch(() => { if (alive) { setFailed(true); setChoices([]); } });
    return () => { alive = false; };
  }, [model, field.key]);
  const allowCustom = field.allowCustom ?? (field.key === "category" ? true : RELATION_SOURCE[field.key]?.allowCustom);
  return (
    <>
      <ChoiceSelect label={label} value={value} onChange={onChange} required={required} choices={choices ?? []}
        allowCustom={allowCustom} placeholder={choices === null ? "Carregando..." : `Buscar ${label.toLowerCase()}...`} />
      {failed && <span className="block text-xs text-red-600 mt-1">Não foi possível carregar a lista{allowCustom ? "; digite o nome" : ""}.</span>}
    </>
  );
}
/** Valor gravado -> texto do campo ao abrir a edição (já pontuado). */
function toFieldText(f: { key: string; label: string; type?: string }, v: unknown): string {
  if (v === null || v === undefined) return "";
  const kind = maskKind(f);
  if (kind === "money") return moneyToInput(v);
  if (kind && kind !== "email") return MASK[kind](String(v));
  return String(v);
}
/** Campo pontuado preenchido pela metade não salva fingindo que está certo. */
function maskError(f: { key: string; label: string; type?: string }, v: string): string | null {
  if (!v.trim()) return null;
  const kind = maskKind(f);
  const ok =
    kind === "cpfCnpj" ? isCompleteCpfCnpj(v) :
    kind === "cnpj" ? isCompleteCnpj(v) :
    kind === "cpf" ? isCompleteCpf(v) :
    kind === "phone" ? isCompletePhone(v) :
    kind === "cep" ? isCompleteCep(v) :
    kind === "time" ? isValidTime24(normalizeTime24(v)) :
    kind === "money" ? !Number.isNaN(parseMoneyBR(v)) :
    kind === "integer" ? !Number.isNaN(parseIntegerBR(v)) :
    true;
  if (ok) return null;
  const hint = kind === "time" ? "use o formato 24h, como 08:00 ou 20:30" : `complete como em ${MASK_PLACEHOLDER[kind as MaskKind] ?? "o exemplo do campo"}`;
  return `Confira o campo ${f.label}: ${hint}.`;
}
/** Colunas com valor padrão que não aceitam vazio: ao criar, em branco vira
 *  o padrão; ao editar, limpar daria erro, então o campo é obrigatório. */
const REQUIRED_ON_EDIT = ["kind", "status", "value", "price", "quantity", "total"];
export default function CrudTable({ model, columns, createLabel, fields = [], title, onCreate, onEditRow, onViewRow, refreshKey, kindFilter, scopeFilter, fieldDefaults, categoryFilter, extraAction }: {
  model: string; columns: Col[]; createLabel: string; fields?: CrudField[]; title?: string;
  /** Filtro exato por tipo (ex.: "Atestado" lista só atestados). */
  kindFilter?: string;
  /** Bloco de origem: lista só os registros deste bloco e grava o bloco ao
   *  criar/editar, para blocos que compartilham a tabela não vazarem um
   *  para o outro. */
  scopeFilter?: string;
  /** Valores iniciais do formulário de criação neste bloco (ex.: Tipo Pagar). */
  fieldDefaults?: Record<string, string>;
  /** Lista só registros desta categoria (ex.: Medicamentos) e grava nela. */
  categoryFilter?: string;
  /** Ação extra por linha (ex.: imprimir o documento). */
  extraAction?: (row: Record<string, unknown>) => React.ReactNode;
  /** Quando informado, o botão criar chama isto (ex.: formulário completo) em vez do formulário simples. */
  onCreate?: () => void;
  /** Quando informado, o lápis chama isto com a linha. */
  onEditRow?: (row: Record<string, unknown>) => void;
  /** Quando informado, clicar na linha chama isto (ver, sem editar). */
  onViewRow?: (row: Record<string, unknown>) => void;
  /** Mude o valor para recarregar a tabela de fora (ex.: depois de salvar em outro formulário). */
  refreshKey?: number;
}) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { sort, th } = useSort(() => setPage(1));
  async function load() {
    setLoading(true);
    try {
      const kind = kindFilter ? `&kind=${encodeURIComponent(kindFilter)}` : "";
      const scope = scopeFilter ? `&scope=${encodeURIComponent(scopeFilter)}` : "";
      const cat = categoryFilter ? `&category=${encodeURIComponent(categoryFilter)}` : "";
      const r = await fetch(`/api/crud/${model}?q=${encodeURIComponent(q)}&page=${page}${kind}${scope}${cat}${sort ? `&sort=${sort.key}&dir=${sort.dir}` : ""}`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        // Erro de carga não é lista vazia: avisa e oferece tentar de novo.
        setLoadError(j.error || "Não foi possível carregar os registros.");
        setRows([]); setTotal(null);
      } else {
        setLoadError(null);
        setRows(j.rows || []);
        setTotal(typeof j.total === "number" ? j.total : null);
      }
    } catch {
      setLoadError("Falha de conexão ao carregar os registros.");
      setRows([]); setTotal(null);
    }
    setLoading(false);
  }
  useEffect(() => { load(); }, [q, page, refreshKey, kindFilter, scopeFilter, categoryFilter, sort]);
  useEffect(() => {
    const onUnit = () => { setPage(1); load(); };
    window.addEventListener("oral:unit-changed", onUnit);
    return () => window.removeEventListener("oral:unit-changed", onUnit);
  }, [q, kindFilter, scopeFilter, sort]);
  const totalPages = total != null ? Math.max(1, Math.ceil(total / 10)) : (rows.length < 10 ? page : page + 1);
  useEffect(() => { if (total != null && page > totalPages) setPage(totalPages); }, [total]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    for (const f of fields) {
      const err = maskError(f, form[f.key] ?? "");
      if (err) { toast(err, "err"); setSaving(false); return; }
      const isChoice = f.options || SELECT_OPTIONS[`${model}.${f.key}`] || RELATION_SOURCE[f.key] || f.key === "category";
      const reqChoice = isChoice && ((REQUIRED[model] ?? []).includes(f.key) || (editing !== null && REQUIRED_ON_EDIT.includes(f.key))) && !(f.key === "kind" && kindFilter);
      if (reqChoice && !(form[f.key] ?? "").trim()) { toast(`Selecione o campo ${f.label}.`, "err"); setSaving(false); return; }
    }
    // Regra de negócio que não pode salvar torto: valor negativo e
    // restante maior que o total da parcela/cobrança.
    const num = (k: string) => { const v = parseMoneyBR(form[k] ?? ""); return Number.isNaN(v) ? null : v; };
    if (model === "installments") {
      const total = num("totalValue"), rest = num("remainingValue");
      if ((total !== null && total < 0) || (rest !== null && rest < 0)) { toast("Valor não pode ser negativo.", "err"); setSaving(false); return; }
      if (total !== null && rest !== null && rest > total) { toast("Valor Restante não pode ser maior que o Valor Total.", "err"); setSaving(false); return; }
    }
    if (model === "financialTransactions" && (num("amount") ?? 0) < 0) { toast("Valor não pode ser negativo.", "err"); setSaving(false); return; }
    if (model === "agreements" && (num("value") ?? 0) < 0) { toast("Valor não pode ser negativo.", "err"); setSaving(false); return; }
    const body: Record<string, unknown> = {};
    for (const f of fields) {
      const v = form[f.key] ?? "";
      const kind = maskKind(f);
      body[f.key] =
        f.type === "units" ? v.split(",").filter(Boolean) :
        kind === "money" ? (v.trim() === "" ? null : parseMoneyBR(v)) :
        kind === "integer" ? (v.trim() === "" ? null : parseIntegerBR(v)) :
        kind === "time" && v.trim() ? normalizeTime24(v) :
        kind === "email" ? v.trim().toLowerCase() :
        v;
    }
    // Bloco filtrado por tipo grava o tipo junto: o registro não some da lista.
    if (kindFilter) body.kind = kindFilter;
    // Bloco separado grava a origem junto: o registro fica só neste bloco.
    if (scopeFilter) body.sourceBlock = scopeFilter;
    if (categoryFilter && !body.category) body.category = categoryFilter;
    try {
      const r = await fetch(`/api/crud/${model}${editing ? `?id=${editing}` : ""}`, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) {
        // Não fecha o painel fingindo que salvou: mostra o erro e mantém os dados.
        const j = await r.json().catch(() => ({}));
        toast(j.error || "Não foi possível salvar. Confira os campos obrigatórios (*) e tente novamente.", "err");
        setSaving(false);
        return;
      }
    } catch {
      toast("Falha de conexão ao salvar. Tente novamente.", "err");
      setSaving(false);
      return;
    }
    setSaving(false);
    setShowForm(false); setEditing(null); setForm({});
    toast(editing ? "Registro atualizado." : "Registro criado.");
    load();
  }
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  async function remove(id: string) {
    setDeleting(true);
    try {
      const r = await fetch(`/api/crud/${model}?id=${id}`, { method: "DELETE" });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        toast(j.error || "Não foi possível excluir este registro.", "err");
        setDeleting(false);
        setConfirmDelete(null);
        return;
      }
    } catch {
      toast("Falha de conexão ao excluir. Tente novamente.", "err");
      setDeleting(false);
      setConfirmDelete(null);
      return;
    }
    setDeleting(false);
    setConfirmDelete(null);
    toast("Registro excluído.");
    load();
  }
  function fmt(v: unknown, key?: string, label?: string): string {
    return fmtCell(v, key, label);
  }
  return (
    <div>
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">{title ? <h2 className="section-title">{title}</h2> : <span /> }<button className="btn-primary" onClick={() => { if (onCreate) { onCreate(); return; } setShowForm(true); setEditing(null); setForm(Object.fromEntries(fields.flatMap((f) => {
          const d = fieldDefaults?.[f.key] ?? SELECT_DEFAULTS[`${model}.${f.key}`] ?? (f.key === "kind" && scopeFilter === "entrada-xml" ? "Entrada" : f.key === "kind" && scopeFilter === "ajustes-programados" ? "Ajuste" : undefined);
          return d ? [[f.key, d]] : [];
        }))); }} title={createLabel}><Plus size={16} />{createLabel}</button></div>
      <FilterBar onSearch={(v) => { setQ(v); setPage(1); }} />
      {showForm && (
        <Drawer
          wide
          title={editing && title ? `Editar — ${title}` : createLabel}
          subtitle={editing ? "Altere os campos e salve." : "Preencha os campos para criar."}
          onClose={() => setShowForm(false)}
          footer={
            <div className="flex gap-2">
              <button type="submit" form="crud-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar"}</button>
              <button type="button" className="btn-ghost flex-1" onClick={() => setShowForm(false)}>Cancelar</button>
            </div>
          }
        >
          <form id="crud-form" onSubmit={save} className="form-grid">
            {fields.map((f) => {
              if (f.type === "units") return <div key={f.key} className="field-wide"><UnitChecks label={f.label} value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} /></div>;
              // Tipo do bloco já vem definido (Atestado, Receita...): não pede de novo.
              if (f.key === "kind" && kindFilter) return null;
              // kind vem do bloco quando há kindFilter: não precisa ser digitado.
              const req = (((REQUIRED[model] ?? []).includes(f.key) || (editing !== null && REQUIRED_ON_EDIT.includes(f.key))) && !(f.key === "kind" && kindFilter)) || (f.key === "password" && !editing);
              const wide = f.type === "textarea" || ["content", "message", "description", "name", "title", "documentTitle", "notes", "address"].includes(f.key);
              return (
              <label key={f.key} className={`field-label${wide ? " field-wide" : ""}`}>{f.label}{req && <span className="text-red-600"> *</span>}
                {(f.options || SELECT_OPTIONS[`${model}.${f.key}`])
                  ? <ChoiceSelect label={f.label} value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} required={req} allowCustom={f.allowCustom}
                      choices={(f.options ?? SELECT_OPTIONS[`${model}.${f.key}`]).map((v) => typeof v === "string" ? { value: v } : v)} />
                  : (RELATION_SOURCE[f.key] || f.key === "category")
                  ? <RelationSelect model={model} field={f} label={f.label} value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} required={req} />
                  : f.type === "date"
                  ? <DateInput wrapClassName="mt-1.5" value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} required={req} label={f.label} />
                  : maskKind(f) === "time"
                  ? <TimeInput wrapClassName="mt-1.5" value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} required={req} label={f.label} />
                  : (f.type === "textarea" || ["content", "message"].includes(f.key))
                  ? <textarea className="input-box mt-1.5" rows={5} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required={req} placeholder="Texto completo..." />
                  : (() => {
                      const kind = maskKind(f);
                      return <input className="input-box mt-1.5 tabular-nums" type={f.type === "password" ? "password" : kind === "email" ? "email" : "text"} inputMode={kind === "money" || kind === "integer" ? "decimal" : kind && kind !== "cro" ? "numeric" : undefined} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: kind && kind !== "email" ? MASK[kind](e.target.value) : e.target.value })} required={req} autoComplete={f.type === "password" ? "new-password" : kind === "phone" ? "tel" : kind === "cep" ? "postal-code" : kind === "email" ? "email" : undefined} placeholder={f.key === "password" && editing ? "Deixe em branco para manter" : kind ? MASK_PLACEHOLDER[kind] : undefined} />;
                    })()}
              </label>
              );
            })}
          </form>
        </Drawer>
      )}
      {loading ? (
        <div className="skeleton" aria-label="Carregando">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : loadError ? (
        <div className="empty-state">
          <LoadError>{loadError}</LoadError>
          <button className="btn-ghost mt-3" onClick={load}>Tentar novamente</button>
        </div>
      ) : rows.length === 0 ? <p className="empty-state">Nenhum registro encontrado.</p> : (
        <div className="table-wrap"><table className="data-table min-w-[560px]"><thead><tr>{columns.map((c) => th(c.key, c.label))}<th className="text-right w-[104px]">Ações</th></tr></thead>
        <tbody>{rows.map((r) => (<tr key={String(r.id)} onClick={onViewRow ? () => onViewRow(r) : undefined} className={onViewRow ? "cursor-pointer" : undefined}>{columns.map((c) => <td key={c.key}>{fmt((r as Record<string, unknown>)[c.key], c.key, c.label)}</td>)}<td onClick={(e) => e.stopPropagation()}><span className="flex gap-1 justify-end">{extraAction?.(r)}<button title="Editar" aria-label={`Editar ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="btn-icon btn-icon-sm" onClick={() => { if (onEditRow) { onEditRow(r); return; } setEditing(String(r.id)); setForm(Object.fromEntries(Object.entries(r).map(([k, v]) => {
                  const f = fields.find((x) => x.key === k);
                  if (f?.type === "date" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return [k, v.slice(0, 10)];
                  return [k, f ? toFieldText(f, v) : typeof v === "string" ? v : v == null ? "" : String(v)];
                }))); setShowForm(true); }}><Pencil size={15} /></button><button title="Excluir" aria-label={`Excluir ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(String(r.id))}><Trash2 size={15} /></button></span></td></tr>))}</tbody></table></div>
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Excluir este registro?"
          message="Esta ação não pode ser desfeita."
          busy={deleting}
          onConfirm={() => remove(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
      <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
        <span>{total != null ? `${total} registro${total === 1 ? "" : "s"} · 10 por página` : "10 por página"}</span>
        <Pagination page={page} totalPages={totalPages} onPage={setPage} />
      </div>
    </div>
  );
}
