"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, Filter, Pencil, Trash2, Plus, X } from "lucide-react";
import Drawer from "./Drawer";
import ConfirmDialog from "./ConfirmDialog";
import Pagination from "./Pagination";
import { toast } from "@/lib/toast";
import LoadError from "@/components/LoadError";
import { useSort } from "./useSort";
import { SelectBusca } from "./SelectBusca";

type Section = { id: string; code: string; name: string; unitId: string | null };
type Product = { id: string; unitId: string | null; sectionId?: string | null; name?: string; quantity?: number; minStock?: number };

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
  const [form, setForm] = useState<{ id?: string; code: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Section | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const fetchAllPages = async (model: string) => {
        const first = await fetch(`/api/crud/${model}?take=500&page=1`);
        const j = await first.json().catch(() => ({}));
        if (!first.ok) return { ok: false, j };
        const pages = Math.min(20, Math.ceil((j.total || 0) / 500));
        const rest = pages > 1
          ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => fetch(`/api/crud/${model}?take=500&page=${i + 2}`).then((r) => r.json()).catch(() => ({ rows: [] }))))
          : [];
        return { ok: true, j: { rows: [j, ...rest].flatMap((x) => x.rows || []) } };
      };
      const [s1, s2] = await Promise.all([fetchAllPages("stockSections"), fetchAllPages("stockProducts")]);
      const r1 = { ok: s1.ok }, r2 = { ok: s2.ok };
      const j1 = s1.j, j2 = s2.j;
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
  useEffect(() => {
    const onUnit = () => { setPage(1); setForm(null); setConfirmDelete(null); load(); };
    window.addEventListener("oral:unit-changed", onUnit);
    return () => window.removeEventListener("oral:unit-changed", onUnit);
  }, [load]);

  const unitName = (id: string | null) => units.find((u) => u.id === id)?.name ?? "—";
  const filtered = rows.filter((r) =>
    (!fCode || r.code.toLowerCase().includes(fCode.toLowerCase())) &&
    (!fUnit || unitName(r.unitId).toLowerCase().includes(fUnit.toLowerCase())) &&
    (!fName || r.name.toLowerCase().includes(fName.toLowerCase()))
  );
  const perPage = 10;
  // Conta os produtos DA SEÇÃO (sectionId), não os da unidade inteira.
  const sectionProducts = (r: Section) => products.filter((p) => p.sectionId === r.id);
  const productCount = (r: Section) => sectionProducts(r).length;
  const lowCount = (r: Section) => sectionProducts(r).filter((p) => (p.minStock ?? 0) > 0 && (p.quantity ?? 0) < (p.minStock ?? 0)).length;
  const unassigned = products.filter((p) => !p.sectionId).length;
  const { th, apply } = useSort(() => setPage(1));
  const pageRows = apply(filtered, (r, k) => (k === "unit" ? unitName(r.unitId) : k === "products" ? productCount(r) : k === "low" ? lowCount(r) : k === "code" ? r.code : r.name)).slice((page - 1) * perPage, page * perPage);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    try {
      const r = await fetch(`/api/crud/stockSections${form.id ? `?id=${form.id}` : ""}`, {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: form.code, name: form.name }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        toast(j.error || "Não foi possível salvar a seção. Confira os campos e tente novamente.", "err");
        return;
      }
      toast(form.id ? "Seção atualizada." : "Seção criada.");
      setForm(null);
      load();
    } catch {
      toast("Falha de conexão ao salvar a seção. Ela não foi salva — tente novamente.", "err");
    } finally {
      setSaving(false);
    }
  }

  async function remove(section: Section) {
    setDeleting(true);
    try {
      const r = await fetch(`/api/crud/stockSections?id=${section.id}`, { method: "DELETE" });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        toast(j.error || "Não foi possível excluir esta seção. Ela continua na lista — tente novamente.", "err");
        return;
      }
      setRows((rs) => rs.filter((r) => r.id !== section.id));
      toast("Seção excluída.");
    } catch {
      toast("Falha de conexão ao excluir esta seção. Ela continua na lista — tente novamente.", "err");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  }

  function limpar() { setFCode(""); setFUnit(""); setFName(""); setPage(1); }

  return (
    <div className="card p-5 sm:p-6 animate-fade-up">
      <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
        <h2 className="section-title">Seção de estoque</h2>
        <div className="flex gap-2">
          <button onClick={() => { setForm({ code: "", name: "" }); }} className="btn-primary">
            <Plus size={16} />Nova seção
          </button>
          <button onClick={onClose} aria-label="Voltar aos blocos" title="Voltar" className="btn-icon btn-icon-box shrink-0"><X size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <div>
        <div className="filter-panel">
          <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 w-full text-left" aria-expanded={showFilters}>
            <span className="text-blue-600 inline-flex" aria-hidden="true"><Filter size={18} /></span>
            <span className="text-slate-700 text-sm">Utilize o filtro para melhorar a sua pesquisa.</span>
            <ChevronDown size={18} className={`ml-auto text-slate-500 transition-transform duration-300 ${showFilters ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] gap-3 mt-3 items-end">
              <label className="field-label">Cód<input className="input-box mt-1.5" value={fCode} onChange={(e) => { setFCode(e.target.value); setPage(1); }} /></label>
              <label className="field-label">Unidade
                <SelectBusca className="input-box mt-1.5" value={fUnit} onChange={(e) => { setFUnit(e.target.value); setPage(1); }}>
                  <option value="">Todas</option>
                  {units.map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Nome da seção<input className="input-box mt-1.5" value={fName} onChange={(e) => { setFName(e.target.value); setPage(1); }} /></label>
              <button onClick={limpar} className="btn-ghost justify-self-start"><X size={15} />Limpar</button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="skeleton" aria-label="Carregando">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton-row" />)}
          </div>
        ) : loadError ? (
          <div className="py-8 text-center">
            <LoadError>{loadError}</LoadError>
            <button className="btn-ghost mt-3" onClick={load}>Tentar novamente</button>
          </div>
        ) : (
          <div className="table-wrap mt-4 ">
            <table className="data-table min-w-[560px]">
              <thead><tr>{th("code", "Cód")}{th("unit", "Unidade")}{th("name", "Nome da seção")}{th("products", "Produtos na seção")}{th("low", "Abaixo do mínimo")}<th>Ações</th></tr></thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr><td colSpan={6} className="empty-cell">Nenhuma seção encontrada.</td></tr>
                ) : pageRows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.code}</td>
                    <td>{unitName(r.unitId)}</td>
                    <td>{r.name}</td>
                    <td>{productCount(r)}</td>
                    <td>{lowCount(r) > 0 ? <span className="pill pill-warning">{lowCount(r)}</span> : "0"}</td>
                    <td>
                      <span className="flex gap-1">
                        <button onClick={() => { setForm({ id: r.id, code: r.code, name: r.name }); }} title="Editar" aria-label={`Editar seção ${r.name}`} className="btn-icon btn-icon-sm"><Pencil size={15} /></button>
                        <button onClick={() => setConfirmDelete(r)} title="Excluir" aria-label={`Excluir seção ${r.name}`} className="btn-icon btn-icon-danger btn-icon-sm"><Trash2 size={15} /></button>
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
          <Pagination page={page} totalPages={Math.max(1, Math.ceil(filtered.length / perPage))} onPage={setPage} />
        </div>
      </div>

      {unassigned > 0 && (
        <p className="text-sm text-slate-500 mt-3">
          {unassigned} produto{unassigned === 1 ? "" : "s"} sem seção — atribua a seção no Cadastro Produto para entrar nesta contagem.
        </p>
      )}
      {form && (
        <Drawer
          title={form.id ? "Editar seção" : "Nova seção"}
          subtitle={form.id ? "Altere os campos e salve." : "Preencha os campos para criar."}
          onClose={() => setForm(null)}
          footer={
            <div className="flex gap-2">
              <button type="submit" form="secao-form" disabled={saving} className="btn-primary flex-1">
                <Check size={16} />{saving ? "Salvando..." : "Salvar"}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancelar</button>
            </div>
          }
        >
          <form id="secao-form" onSubmit={save} className="space-y-4">
            <label className="field-label">Código<span className="text-red-600"> *</span>
              <input className="input-box mt-1.5" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
            </label>
            <label className="field-label">Nome da seção<span className="text-red-600"> *</span>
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
