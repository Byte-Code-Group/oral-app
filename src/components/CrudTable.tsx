
"use client";
import { useEffect, useState } from "react";
import { Pencil, Trash2, Plus, ChevronLeft, ChevronRight, Check } from "lucide-react";
import FilterBar from "./FilterBar";
export type Col = { key: string; label: string };
export default function CrudTable({ model, columns, createLabel, fields, title }: { model: string; columns: Col[]; createLabel: string; fields: { key: string; label: string; type?: string }[]; title: string }) {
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
  useEffect(() => { load(); }, [q, page]);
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
      <div className="flex justify-between items-center mb-3"><h2 className="text-lg text-slate-900">{title}</h2><button className="btn-primary inline-flex items-center gap-2" onClick={() => { setShowForm(true); setEditing(null); setForm({}); }}><Plus size={16} />{createLabel}</button></div>
      <FilterBar onSearch={(v) => { setQ(v); setPage(1); }} />
      {showForm && (
        <form onSubmit={save} className="card p-4 mb-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {fields.map((f) => (
            <label key={f.key} className="text-sm text-slate-500">{f.label}
              <input className="input-box mt-1" type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required={f.key === "name" || f.key === "title"} />
            </label>
          ))}
          <div className="md:col-span-2 flex gap-2"><button className="btn-primary inline-flex items-center gap-2" type="submit"><Check size={16} />Salvar</button><button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button></div>
        </form>
      )}
      {loading ? <p>Carregando...</p> : rows.length === 0 ? <p className="text-slate-500 py-6 text-center">Nenhum item encontrado</p> : (
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="table-head"><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Ações</th></tr></thead>
        <tbody>{rows.map((r) => (<tr key={String(r.id)} className="border-b">{columns.map((c) => <td key={c.key} className="px-3 py-2">{fmt((r as Record<string, unknown>)[c.key])}</td>)}<td className="px-3 py-2"><span className="flex gap-1"><button title="Editar" aria-label={`Editar ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50" onClick={() => { setEditing(String(r.id)); setForm(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" ? v : v == null ? "" : String(v)]))); setShowForm(true); }}><Pencil size={16} /></button><button title="Excluir" aria-label={`Excluir ${fmt((r as Record<string, unknown>)[columns[0]?.key ?? "id"])}`} className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50" onClick={() => remove(String(r.id))}><Trash2 size={16} /></button></span></td></tr>))}</tbody></table></div>
      )}
      <div className="flex justify-between items-center mt-3 text-sm text-slate-500"><span>Itens por página: 10</span><div className="flex gap-2 items-center"><button className="btn-ghost inline-flex items-center gap-1" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15} />Anterior</button><span>Página {page}</span><button className="btn-ghost inline-flex items-center gap-1" onClick={() => setPage(page + 1)}>Próximo<ChevronRight size={15} /></button></div></div>
    </div>
  );
}
