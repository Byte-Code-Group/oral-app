
"use client";
import { useEffect, useState } from "react";
import { Pencil, Trash2, Plus, Check } from "lucide-react";
import { fmtCell } from "@/lib/utils";
import FilterBar from "./FilterBar";
import Drawer from "./Drawer";
import Pagination from "./Pagination";
import ConfirmDialog from "./ConfirmDialog";
export type Col = { key: string; label: string };
export default function CrudTable({ model, columns, createLabel, fields = [], title, onCreate, onEditRow, refreshKey, kindFilter, scopeFilter }: {
  model: string; columns: Col[]; createLabel: string; fields?: { key: string; label: string; type?: string }[]; title?: string;
  /** Filtro exato por tipo (ex.: "Atestado" lista só atestados). */
  kindFilter?: string;
  /** Bloco de origem: lista só os registros deste bloco e grava o bloco ao
   *  criar/editar, para blocos que compartilham a tabela não vazarem um
   *  para o outro. */
  scopeFilter?: string;
  /** Quando informado, o botão criar chama isto (ex.: formulário completo) em vez do formulário simples. */
  onCreate?: () => void;
  /** Quando informado, o lápis (e o clique na linha) chama isto com a linha. */
  onEditRow?: (row: Record<string, unknown>) => void;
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
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice((n) => (n === msg ? null : n)), 3500);
  }
  async function load() {
    setLoading(true);
    try {
      const kind = kindFilter ? `&kind=${encodeURIComponent(kindFilter)}` : "";
      const scope = scopeFilter ? `&scope=${encodeURIComponent(scopeFilter)}` : "";
      const r = await fetch(`/api/crud/${model}?q=${encodeURIComponent(q)}&page=${page}${kind}${scope}`);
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
  useEffect(() => { load(); }, [q, page, refreshKey, kindFilter, scopeFilter]);
  useEffect(() => {
    const onUnit = () => { setPage(1); load(); };
    window.addEventListener("oral:unit-changed", onUnit);
    return () => window.removeEventListener("oral:unit-changed", onUnit);
  }, [q, kindFilter, scopeFilter]);
  const totalPages = total != null ? Math.max(1, Math.ceil(total / 10)) : (rows.length < 10 ? page : page + 1);
  useEffect(() => { if (total != null && page > totalPages) setPage(totalPages); }, [total]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError(null);
    const body: Record<string, unknown> = {};
    for (const f of fields) { const v = form[f.key] ?? ""; body[f.key] = f.type === "number" ? (v.trim() === "" ? null : Number(v)) : v; }
    // Bloco filtrado por tipo grava o tipo junto: o registro não some da lista.
    if (kindFilter) body.kind = kindFilter;
    // Bloco separado grava a origem junto: o registro fica só neste bloco.
    if (scopeFilter) body.sourceBlock = scopeFilter;
    try {
      const r = await fetch(`/api/crud/${model}${editing ? `?id=${editing}` : ""}`, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) {
        // Não fecha o painel fingindo que salvou: mostra o erro e mantém os dados.
        const j = await r.json().catch(() => ({}));
        setError(j.error || "Não foi possível salvar. Confira os campos obrigatórios (*) e tente novamente.");
        setSaving(false);
        return;
      }
    } catch {
      setError("Falha de conexão ao salvar. Tente novamente.");
      setSaving(false);
      return;
    }
    setSaving(false);
    setShowForm(false); setEditing(null); setForm({});
    flash(editing ? "Registro atualizado." : "Registro criado.");
    load();
  }
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  async function remove(id: string) {
    setDeleting(true);
    setError(null);
    try {
      const r = await fetch(`/api/crud/${model}?id=${id}`, { method: "DELETE" });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setError(j.error || "Não foi possível excluir este registro.");
        setDeleting(false);
        setConfirmDelete(null);
        return;
      }
    } catch {
      setError("Falha de conexão ao excluir. Tente novamente.");
      setDeleting(false);
      setConfirmDelete(null);
      return;
    }
    setDeleting(false);
    setConfirmDelete(null);
    flash("Registro excluído.");
    load();
  }
  function fmt(v: unknown, key?: string, label?: string): string {
    return fmtCell(v, key, label);
  }
  return (
    <div>
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">{title ? <h2 className="text-lg text-slate-900 font-semibold">{title}</h2> : <span /> }<button className="btn-primary inline-flex items-center gap-1.5" onClick={() => { if (onCreate) { onCreate(); return; } setError(null); setShowForm(true); setEditing(null); setForm({}); }} title={createLabel}><Plus size={16} />{createLabel}</button></div>
      <FilterBar onSearch={(v) => { setQ(v); setPage(1); }} />
      {error && !showForm && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-3">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-3 py-2 mb-3">{notice}</p>}
      {showForm && (
        <Drawer
          title={editing && title ? `Editar — ${title}` : createLabel}
          subtitle={editing ? "Altere os campos e salve." : "Preencha os campos para criar."}
          onClose={() => setShowForm(false)}
          footer={
            <div className="flex gap-2">
              <button type="submit" form="crud-form" disabled={saving} className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 disabled:opacity-60"><Check size={16} />{saving ? "Salvando..." : "Salvar"}</button>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button>
            </div>
          }
        >
          <form id="crud-form" onSubmit={save} className="space-y-4">
            {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</p>}
            {fields.map((f) => {
              const req = ["name", "title", "description", "documentTitle", "username", "displayName", "productName", "number", "clientName", "code", "date", "time"].includes(f.key) || (f.key === "password" && !editing);
              return (
              <label key={f.key} className="block text-sm font-medium text-slate-700">{f.label}{req && <span className="text-red-600"> *</span>}
                <input className="input-box mt-1.5" type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "password" ? "password" : "text"} step={f.type === "number" ? "any" : undefined} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required={req} autoComplete={f.type === "password" ? "new-password" : undefined} placeholder={f.key === "password" && editing ? "Deixe em branco para manter" : undefined} />
              </label>
              );
            })}
          </form>
        </Drawer>
      )}
      {loading ? (
        <div className="space-y-2 py-2" aria-label="Carregando">
          {[0, 1, 2].map((i) => <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : loadError ? (
        <div className="py-8 text-center">
          <p role="alert" className="text-red-700 text-sm">{loadError}</p>
          <button className="btn-ghost text-sm mt-3" onClick={load}>Tentar novamente</button>
        </div>
      ) : rows.length === 0 ? <p className="text-slate-500 py-6 text-center">Nenhum registro encontrado.</p> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80"><table className="w-full text-sm min-w-[560px]"><thead className="table-head"><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Ações</th></tr></thead>
        <tbody>{rows.map((r) => (<tr key={String(r.id)} onClick={onEditRow ? () => onEditRow(r) : undefined} className={`table-row border-b border-slate-100 last:border-0 ${onEditRow ? "cursor-pointer" : ""}`}>{columns.map((c) => <td key={c.key} className="px-3 py-2.5">{fmt((r as Record<string, unknown>)[c.key], c.key, c.label)}</td>)}<td className="px-3 py-2" onClick={(e) => e.stopPropagation()}><span className="flex gap-1"><button title="Editar" aria-label={`Editar ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="btn-icon !w-8 !h-8" onClick={() => { if (onEditRow) { onEditRow(r); return; } setError(null); setEditing(String(r.id)); setForm(Object.fromEntries(Object.entries(r).map(([k, v]) => {
                  const f = fields.find((x) => x.key === k);
                  if (f?.type === "date" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return [k, v.slice(0, 10)];
                  return [k, typeof v === "string" ? v : v == null ? "" : String(v)];
                }))); setShowForm(true); }}><Pencil size={15} /></button><button title="Excluir" aria-label={`Excluir ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="btn-icon btn-icon-danger !w-8 !h-8" onClick={() => setConfirmDelete(String(r.id))}><Trash2 size={15} /></button></span></td></tr>))}</tbody></table></div>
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
