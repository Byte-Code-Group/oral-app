"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Filter, Pencil, Trash2, Plus, X } from "lucide-react";
import Drawer from "./Drawer";
import ConfirmDialog from "./ConfirmDialog";
import Pagination from "./Pagination";

type Section = { id: string; code: string; name: string; unitId: string | null };
type Product = { id: string; unitId: string | null };

/** Seções de estoque: lista com filtros reais e criar/editar no painel lateral. */
export default function SecaoEstoqueModal({ units, onClose }: { units: { id: string; name: string }[]; onClose: () => void }) {
  const [rows, setRows] = useState<Section[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fCode, setFCode] = useState("");
  const [fUnit, setFUnit] = useState("");
  const [fName, setFName] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState<{ id?: string; code: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Section | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        fetch("/api/crud/stockSections?take=500"),
        fetch("/api/crud/stockProducts?take=500"),
      ]);
      const j1 = await r1.json().catch(() => ({}));
      const j2 = await r2.json().catch(() => ({}));
      if (!r1.ok || !r2.ok) {
        setLoadError(j1.error || j2.error || "Não foi possível carregar as seções de estoque.");
        return;
      }
      setLoadError(null);
      setRows(j1.rows || []);
      setProducts(j2.rows || []);
    } catch {
      setLoadError("Falha de conexão ao carregar as seções de estoque.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const unitName = (id: string | null) => units.find((u) => u.id === id)?.name ?? "—";
  const filtered = rows.filter((r) =>
    (!fCode || r.code.toLowerCase().includes(fCode.toLowerCase())) &&
    (!fUnit || unitName(r.unitId).toLowerCase().includes(fUnit.toLowerCase())) &&
    (!fName || r.name.toLowerCase().includes(fName.toLowerCase()))
  );
  const perPage = 10;
  const pageRows = filtered.slice((page - 1) * perPage, page * perPage);
  const from = filtered.length === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(filtered.length, page * perPage);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice((n) => (n === msg ? null : n)), 3500);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form || saving) return;
    setSaving(true); setError(null);
    try {
      const r = await fetch(`/api/crud/stockSections${form.id ? `?id=${form.id}` : ""}`, {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: form.code, name: form.name }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setError(j.error || "Não foi possível salvar a seção. Confira os campos e tente novamente.");
        return;
      }
      flash(form.id ? "Seção atualizada." : "Seção criada.");
      setForm(null);
      load();
    } catch {
      setError("Falha de conexão ao salvar a seção. Ela não foi salva — tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(section: Section) {
    setDeleting(true);
    setError(null);
    try {
      const r = await fetch(`/api/crud/stockSections?id=${section.id}`, { method: "DELETE" });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setError(j.error || "Não foi possível excluir esta seção. Ela continua na lista — tente novamente.");
        return;
      }
      setRows((rs) => rs.filter((r) => r.id !== section.id));
      flash("Seção excluída.");
    } catch {
      setError("Falha de conexão ao excluir esta seção. Ela continua na lista — tente novamente.");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  }

  function limpar() { setFCode(""); setFUnit(""); setFName(""); setPage(1); }

  return (
    <div className="card p-5 sm:p-6 animate-fade-up">
      <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
        <h2 className="text-lg text-slate-900 font-semibold">Seção de estoque</h2>
        <div className="flex gap-2">
          <button onClick={() => { setError(null); setForm({ code: "", name: "" }); }} className="btn-primary inline-flex items-center gap-1.5">
            <Plus size={16} />Nova seção
          </button>
          <button onClick={onClose} aria-label="Voltar aos blocos" title="Voltar" className="btn-icon border border-slate-200 bg-white shrink-0"><X size={18} /></button>
        </div>
      </div>
      {error && !form && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-3">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-3 py-2 mb-3">{notice}</p>}
      <div>
        <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
          <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 w-full text-left" aria-expanded={showFilters}>
            <span className="text-blue-600 inline-flex" aria-hidden="true"><Filter size={18} /></span>
            <span className="text-slate-700 text-sm">Utilize o filtro para melhorar a sua pesquisa.</span>
            <span className="ml-auto text-slate-500" aria-hidden="true">{showFilters ? "⌃" : "⌄"}</span>
          </button>
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-4 items-end">
              <label className="block text-sm">Cód<input className="input-box mt-1 w-full" value={fCode} onChange={(e) => { setFCode(e.target.value); setPage(1); }} /></label>
              <label className="block text-sm">Unidade<input className="input-box mt-1 w-full" value={fUnit} onChange={(e) => { setFUnit(e.target.value); setPage(1); }} /></label>
              <label className="block text-sm">Nome da seção<input className="input-box mt-1 w-full" value={fName} onChange={(e) => { setFName(e.target.value); setPage(1); }} /></label>
              <button onClick={limpar} className="btn-ghost text-sm inline-flex items-center justify-center gap-1.5 w-full"><X size={15} />Limpar filtro</button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-2 py-4" aria-label="Carregando">
            {[0, 1, 2].map((i) => <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />)}
          </div>
        ) : loadError ? (
          <div className="py-8 text-center">
            <p role="alert" className="text-red-700 text-sm">{loadError}</p>
            <button className="btn-ghost text-sm mt-3" onClick={load}>Tentar novamente</button>
          </div>
        ) : (
          <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80">
            <table className="w-full text-sm min-w-[560px]">
              <thead className="table-head"><tr><th>Cód</th><th>Unidade</th><th>Nome da seção</th><th>Produtos na unidade</th><th>Ações</th></tr></thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">Nenhuma seção encontrada.</td></tr>
                ) : pageRows.map((r) => (
                  <tr key={r.id} className="table-row border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2.5">{r.code}</td>
                    <td className="px-3 py-2.5">{unitName(r.unitId)}</td>
                    <td className="px-3 py-2.5">{r.name}</td>
                    <td className="px-3 py-2.5">{products.filter((p) => p.unitId === r.unitId).length}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex gap-1">
                        <button onClick={() => { setError(null); setForm({ id: r.id, code: r.code, name: r.name }); }} title="Editar" aria-label={`Editar seção ${r.name}`} className="btn-icon !w-8 !h-8"><Pencil size={15} /></button>
                        <button onClick={() => setConfirmDelete(r)} title="Excluir" aria-label={`Excluir seção ${r.name}`} className="btn-icon btn-icon-danger !w-8 !h-8"><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
          <span>{filtered.length} {filtered.length === 1 ? "item" : "itens"} · 10 por página</span>
          <span>Itens {from}-{to} de {filtered.length}</span>
          <Pagination page={page} totalPages={Math.max(1, Math.ceil(filtered.length / perPage))} onPage={setPage} />
        </div>
      </div>

      {form && (
        <Drawer
          title={form.id ? "Editar seção" : "Nova seção"}
          subtitle={form.id ? "Altere os campos e salve." : "Preencha os campos para criar."}
          onClose={() => setForm(null)}
          footer={
            <div className="flex gap-2">
              <button type="submit" form="secao-form" disabled={saving} className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 disabled:opacity-60">
                <Check size={16} />{saving ? "Salvando..." : "Salvar"}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancelar</button>
            </div>
          }
        >
          <form id="secao-form" onSubmit={save} className="space-y-4">
            {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</p>}
            <label className="block text-sm font-medium text-slate-700">Código<span className="text-red-600"> *</span>
              <input className="input-box mt-1.5" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
            </label>
            <label className="block text-sm font-medium text-slate-700">Nome da seção<span className="text-red-600"> *</span>
              <input className="input-box mt-1.5" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
          </form>
        </Drawer>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Excluir esta seção?"
          message={`A seção "${confirmDelete.name}" será removida. Esta ação não pode ser desfeita.`}
          busy={deleting}
          onConfirm={() => remove(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
