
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
export default function CrudTable({ model, columns, createLabel, fields = [], title, onCreate, onEditRow, onViewRow, refreshKey, kindFilter, scopeFilter }: {
  model: string; columns: Col[]; createLabel: string; fields?: { key: string; label: string; type?: string }[]; title?: string;
  /** Filtro exato por tipo (ex.: "Atestado" lista só atestados). */
  kindFilter?: string;
  /** Bloco de origem: lista só os registros deste bloco e grava o bloco ao
   *  criar/editar, para blocos que compartilham a tabela não vazarem um
   *  para o outro. */
  scopeFilter?: string;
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
      const r = await fetch(`/api/crud/${model}?q=${encodeURIComponent(q)}&page=${page}${kind}${scope}${sort ? `&sort=${sort.key}&dir=${sort.dir}` : ""}`);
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
  useEffect(() => { load(); }, [q, page, refreshKey, kindFilter, scopeFilter, sort]);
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
      if (err) { toast(err, "err"); return; }
    }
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
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">{title ? <h2 className="section-title">{title}</h2> : <span /> }<button className="btn-primary" onClick={() => { if (onCreate) { onCreate(); return; } setShowForm(true); setEditing(null); setForm({}); }} title={createLabel}><Plus size={16} />{createLabel}</button></div>
      <FilterBar onSearch={(v) => { setQ(v); setPage(1); }} />
      {showForm && (
        <Drawer
          title={editing && title ? `Editar — ${title}` : createLabel}
          subtitle={editing ? "Altere os campos e salve." : "Preencha os campos para criar."}
          onClose={() => setShowForm(false)}
          footer={
            <div className="flex gap-2">
              <button type="submit" form="crud-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar"}</button>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button>
            </div>
          }
        >
          <form id="crud-form" onSubmit={save} className="space-y-4">
            {fields.map((f) => {
              if (f.type === "units") return <UnitChecks key={f.key} label={f.label} value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} />;
              // kind vem do bloco quando há kindFilter: não precisa ser digitado.
              const req = (((REQUIRED[model] ?? []).includes(f.key) || (editing !== null && REQUIRED_ON_EDIT.includes(f.key))) && !(f.key === "kind" && kindFilter)) || (f.key === "password" && !editing);
              return (
              <label key={f.key} className="field-label">{f.label}{req && <span className="text-red-600"> *</span>}
                {f.type === "date"
                  ? <DateInput wrapClassName="mt-1.5" value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} required={req} label={f.label} />
                  : maskKind(f) === "time"
                  ? <TimeInput wrapClassName="mt-1.5" value={form[f.key] ?? ""} onChange={(v) => setForm({ ...form, [f.key]: v })} required={req} label={f.label} />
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
        <div className="table-wrap"><table className="data-table min-w-[560px]"><thead><tr>{columns.map((c) => th(c.key, c.label))}<th>Ações</th></tr></thead>
        <tbody>{rows.map((r) => (<tr key={String(r.id)} onClick={onViewRow ? () => onViewRow(r) : undefined} className={onViewRow ? "cursor-pointer" : undefined}>{columns.map((c) => <td key={c.key}>{fmt((r as Record<string, unknown>)[c.key], c.key, c.label)}</td>)}<td onClick={(e) => e.stopPropagation()}><span className="flex gap-1"><button title="Editar" aria-label={`Editar ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="btn-icon btn-icon-sm" onClick={() => { if (onEditRow) { onEditRow(r); return; } setEditing(String(r.id)); setForm(Object.fromEntries(Object.entries(r).map(([k, v]) => {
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
