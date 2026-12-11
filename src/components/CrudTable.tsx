
"use client";
import { useEffect, useState } from "react";
import { Pencil, Trash2, Plus, ChevronLeft, ChevronRight, Check } from "lucide-react";
import FilterBar from "./FilterBar";
import Drawer from "./Drawer";
export type Col = { key: string; label: string };
export default function CrudTable({ model, columns, createLabel, fields = [], title, onCreate, onEditRow, refreshKey }: {
  model: string; columns: Col[]; createLabel: string; fields?: { key: string; label: string; type?: string }[]; title?: string;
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
  async function load() {
    setLoading(true);
    try { const r = await fetch(`/api/crud/${model}?q=${encodeURIComponent(q)}&page=${page}`); const j = await r.json(); setRows(j.rows || []); } catch { setRows([]); }
    setLoading(false);
  }
  useEffect(() => { load(); }, [q, page, refreshKey]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = {};
    for (const f of fields) { const v = form[f.key] ?? ""; body[f.key] = f.type === "number" ? Number(v) || 0 : v; }
    await fetch(`/api/crud/${model}${editing ? `?id=${editing}` : ""}`, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setShowForm(false); setEditing(null); setForm({}); load();
  }
  async function remove(id: string) {
    if (!confirm("Excluir este registro?")) return;
    await fetch(`/api/crud/${model}?id=${id}`, { method: "DELETE" }); load();
  }
  function fmt(v: unknown): string {
    if (v === null || v === undefined) return "";
    if (typeof v === "object") { const d = v as { name?: string }; return d.name ?? JSON.stringify(v); }
    return String(v);
  }
  return (
    <div>
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">{title ? <h2 className="text-lg text-slate-900 font-semibold">{title}</h2> : <span /> }<button className="btn-primary inline-flex items-center gap-1.5" onClick={() => { if (onCreate) { onCreate(); return; } setShowForm(true); setEditing(null); setForm({}); }} title={createLabel}><Plus size={16} />{createLabel}</button></div>
      <FilterBar onSearch={(v) => { setQ(v); setPage(1); }} />
      {showForm && (
        <Drawer
          title={editing && title ? `Editar — ${title}` : createLabel}
          subtitle={editing ? "Altere os campos e salve." : "Preencha os campos para criar."}
          onClose={() => setShowForm(false)}
          footer={
            <div className="flex gap-2">
              <button type="submit" form="crud-form" className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5"><Check size={16} />Salvar</button>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button>
            </div>
          }
        >
          <form id="crud-form" onSubmit={save} className="space-y-4">
            {fields.map((f) => (
              <label key={f.key} className="block text-sm font-medium text-slate-700">{f.label}
                <input className="input-box mt-1.5" type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required={f.key === "name" || f.key === "title"} />
              </label>
            ))}
          </form>
        </Drawer>
      )}
      {loading ? (
        <div className="space-y-2 py-2" aria-label="Carregando">
          {[0, 1, 2].map((i) => <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : rows.length === 0 ? <p className="text-slate-500 py-6 text-center">Nenhum item encontrado</p> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80"><table className="w-full text-sm min-w-[560px]"><thead className="table-head"><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Ações</th></tr></thead>
        <tbody>{rows.map((r) => (<tr key={String(r.id)} onClick={onEditRow ? () => onEditRow(r) : undefined} className={`table-row border-b border-slate-100 last:border-0 ${onEditRow ? "cursor-pointer" : ""}`}>{columns.map((c) => <td key={c.key} className="px-3 py-2.5">{fmt((r as Record<string, unknown>)[c.key])}</td>)}<td className="px-3 py-2" onClick={(e) => e.stopPropagation()}><span className="flex gap-1"><button title="Editar" aria-label={`Editar ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="btn-icon !w-8 !h-8" onClick={() => { if (onEditRow) { onEditRow(r); return; } setEditing(String(r.id)); setForm(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" ? v : v == null ? "" : String(v)]))); setShowForm(true); }}><Pencil size={15} /></button><button title="Excluir" aria-label={`Excluir ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="btn-icon btn-icon-danger !w-8 !h-8" onClick={() => remove(String(r.id))}><Trash2 size={15} /></button></span></td></tr>))}</tbody></table></div>
      )}
      <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2"><span>10 por página</span><div className="flex gap-1.5 items-center"><button className="btn-icon border border-slate-200 bg-white disabled:opacity-40" disabled={page <= 1} aria-label="Página anterior" title="Anterior" onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button><span className="px-2 font-medium text-slate-700">Página {page}</span><button className="btn-icon border border-slate-200 bg-white" aria-label="Próxima página" title="Próximo" onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button></div></div>
    </div>
  );
}
