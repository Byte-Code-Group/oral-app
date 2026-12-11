"use client";
import { useEffect, useState } from "react";
import { Filter, Pencil, Trash2, Plus, X } from "lucide-react";
import InlineBlock from "./InlineBlock";
import CrudTable from "./CrudTable";
import Pagination from "./Pagination";

type Section = { id: string; code: string; name: string; unitId: string | null };
type Product = { id: string; unitId: string | null };

export default function SecaoEstoqueModal({ units, onClose }: { units: { id: string; name: string }[]; onClose: () => void }) {
  const [rows, setRows] = useState<Section[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [fCode, setFCode] = useState("");
  const [fUnit, setFUnit] = useState("");
  const [fName, setFName] = useState("");
  const [fStock, setFStock] = useState("");
  const [fStatus, setFStatus] = useState("Todos");
  const [showFilters, setShowFilters] = useState(true);
  const [crudOpen, setCrudOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [r1, r2] = await Promise.all([
          fetch("/api/crud/stockSections?q=&page=1").then((r) => r.json()).catch(() => ({ rows: [] })),
          fetch("/api/crud/stockProducts?q=&page=1").then((r) => r.json()).catch(() => ({ rows: [] })),
        ]);
        if (alive) { setRows(r1.rows || []); setProducts(r2.rows || []); }
      } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  const unitName = (id: string | null) => units.find((u) => u.id === id)?.name ?? "—";
  const filtered = rows.filter((r) =>
    (!fCode || r.code.toLowerCase().includes(fCode.toLowerCase())) &&
    (!fUnit || unitName(r.unitId).toLowerCase().includes(fUnit.toLowerCase())) &&
    (!fName || r.name.toLowerCase().includes(fName.toLowerCase())) &&
    (!fStock || String(products.filter((p) => p.unitId === r.unitId).length).includes(fStock))
  );
  const perPage = 10;
  const pageRows = filtered.slice((page - 1) * perPage, page * perPage);
  const from = filtered.length === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(filtered.length, page * perPage);

  async function remove(id: string) {
    if (!confirm("Excluir esta seção?")) return;
    setError(null);
    try {
      const r = await fetch(`/api/crud/stockSections?id=${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("delete");
    } catch {
      setError("Não foi possível excluir esta seção. Ela continua na lista — tente novamente.");
      return;
    }
    setRows((rs) => rs.filter((r) => r.id !== id));
  }
  function limpar() { setFCode(""); setFUnit(""); setFName(""); setFStock(""); setFStatus("Todos"); }

  if (crudOpen) {
    return (
      <InlineBlock title="Seção de estoque" onBack={() => setCrudOpen(false)}>
        <CrudTable
          model="stockSections"
          columns={[{ key: "code", label: "Cód" }, { key: "name", label: "Nome da seção" }]}
          createLabel="Nova seção"
          fields={[{ key: "code", label: "Código" }, { key: "name", label: "Nome da seção" }]}
        />
      </InlineBlock>
    );
  }

  return (
    <div className="card p-5 sm:p-6 animate-fade-up">
      <div className="flex items-start justify-between gap-3 mb-5">
        <h2 className="text-lg text-slate-900 font-semibold">Seção de estoque</h2>
        <button onClick={onClose} aria-label="Voltar aos blocos" title="Voltar" className="btn-icon border border-slate-200 bg-white shrink-0"><X size={18} /></button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-3">{error}</p>}
      <div>
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 w-full text-left">
              <span className="text-blue-600 inline-flex" aria-hidden="true"><Filter size={18} /></span>
              <span className="text-gray-700">Utilize o filtro para melhorar a sua pesquisa.</span>
              <span className="ml-auto text-gray-500">{showFilters ? "⌃" : "⌄"}</span>
            </button>
            {showFilters && (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mt-4 items-end">
                <label className="block text-sm">Cód<input className="input-box mt-1" value={fCode} onChange={(e) => setFCode(e.target.value)} /></label>
                <label className="block text-sm">Unidade<input className="input-box mt-1" value={fUnit} onChange={(e) => setFUnit(e.target.value)} /></label>
                <label className="block text-sm">Nome da seção<input className="input-box mt-1" value={fName} onChange={(e) => setFName(e.target.value)} /></label>
                <label className="block text-sm">Estoques<input className="input-box mt-1" value={fStock} onChange={(e) => setFStock(e.target.value)} /></label>
                <label className="block text-sm">Status
                  <select className="input-box mt-1" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
                    <option>Todos</option><option>Ativo</option><option>Inativo</option>
                  </select>
                </label>
                <button onClick={limpar} className="btn-ghost text-sm inline-flex items-center justify-center gap-1.5 w-full"><X size={15} />Limpar filtro</button>
              </div>
            )}
          </div>

          {loading ? <p className="text-center text-slate-500 py-10">Carregando...</p> : (
            <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80">
              <table className="w-full text-sm min-w-[640px]">
                <thead className="table-head"><tr><th></th><th>Cód</th><th>Unidade</th><th>Nome da seção</th><th>Estoques</th><th>Status</th><th>Ações</th></tr></thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Nenhuma seção encontrada.</td></tr>
                  ) : pageRows.map((r) => (
                    <tr key={r.id} className="table-row border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2.5"><input type="checkbox" /></td>
                      <td className="px-3 py-2.5">{r.code}</td>
                      <td className="px-3 py-2.5">{unitName(r.unitId)}</td>
                      <td className="px-3 py-2.5">{r.name}</td>
                      <td className="px-3 py-2.5">{products.filter((p) => p.unitId === r.unitId).length}</td>
                      <td className="px-3 py-2.5">Ativo</td>
                      <td className="px-3 py-2.5">
                        <span className="flex gap-2">
                          <button onClick={() => setCrudOpen(true)} title="Editar" className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50" aria-label="Editar"><Pencil size={16} /></button>
                          <button onClick={() => remove(r.id)} title="Excluir" className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50" aria-label="Excluir"><Trash2 size={16} /></button>
                          <button onClick={() => setCrudOpen(true)} title="Adicionar" className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50" aria-label="Adicionar"><Plus size={16} /></button>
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
          <div className="flex justify-center mt-6 mb-6">
            <button onClick={() => setCrudOpen(true)} className="px-8 h-12 rounded-xl text-white font-semibold bg-blue-600 hover:bg-blue-700 inline-flex items-center gap-2" style={{ fontSize: 16 }}><Plus size={18} />Nova seção</button>
          </div>
      </div>
    </div>
  );
}
