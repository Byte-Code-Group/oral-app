"use client";
import { useEffect, useState } from "react";
import { Filter, Pencil, Trash2, Plus, X, ChevronLeft, ChevronRight } from "lucide-react";
import CrudOverlay from "./CrudOverlay";

type Section = { id: string; code: string; name: string; unitId: string | null };
type Product = { id: string; unitId: string | null };

export default function SecaoEstoqueModal({ units, onClose }: { units: { id: string; name: string }[]; onClose: () => void }) {
  const [rows, setRows] = useState<Section[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(true);
  const [fCode, setFCode] = useState("");
  const [fUnit, setFUnit] = useState("");
  const [fName, setFName] = useState("");
  const [fStock, setFStock] = useState("");
  const [fStatus, setFStatus] = useState("Todos");
  const [showFilters, setShowFilters] = useState(true);
  const [crudOpen, setCrudOpen] = useState(false);
  const [page, setPage] = useState(1);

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
      setTimeout(() => { if (alive) setToast(false); }, 2000);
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
    await fetch(`/api/crud/stockSections?id=${id}`, { method: "DELETE" });
    setRows((rs) => rs.filter((r) => r.id !== id));
  }
  function limpar() { setFCode(""); setFUnit(""); setFName(""); setFStock(""); setFStatus("Todos"); }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full overflow-y-auto relative" style={{ maxWidth: 1850, maxHeight: 930, height: "95vh" }}>
        <div className="flex items-start justify-between px-6 pt-5">
          <h2 className="font-light text-gray-800" style={{ fontSize: 28 }}>Seção de estoque</h2>
          <button onClick={onClose} aria-label="Fechar" title="Fechar" className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={20} /></button>
        </div>

        <div className="px-6 mt-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 w-full text-left">
              <span className="text-blue-600 inline-flex" aria-hidden="true"><Filter size={18} /></span>
              <span className="text-gray-700">Utilize o filtro para melhorar a sua pesquisa.</span>
              <span className="ml-auto text-gray-500">{showFilters ? "⌃" : "⌄"}</span>
            </button>
            {showFilters && (
              <div className="grid md:grid-cols-5 gap-3 mt-4 items-end">
                <label className="block text-sm">Cód<input className="input-box mt-1" value={fCode} onChange={(e) => setFCode(e.target.value)} /></label>
                <label className="block text-sm">Unidade<input className="input-box mt-1" value={fUnit} onChange={(e) => setFUnit(e.target.value)} /></label>
                <label className="block text-sm">Nome da seção<input className="input-box mt-1" value={fName} onChange={(e) => setFName(e.target.value)} /></label>
                <label className="block text-sm">Estoques<input className="input-box mt-1" value={fStock} onChange={(e) => setFStock(e.target.value)} /></label>
                <div className="flex items-center gap-3">
                  <select className="input-box" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
                    <option>Todos</option><option>Ativo</option><option>Inativo</option>
                  </select>
                  <button onClick={limpar} className="btn-ghost text-sm inline-flex items-center gap-1.5 whitespace-nowrap"><X size={15} />Limpar filtro</button>
                </div>
              </div>
            )}
          </div>

          {loading ? <p className="text-center text-slate-500 py-10">Carregando...</p> : (
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-sm">
                <thead className="table-head"><tr><th></th><th>Cód</th><th>Unidade</th><th>Nome da seção</th><th>Estoques</th><th>Status</th><th>Ações</th></tr></thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Nenhuma seção encontrada.</td></tr>
                  ) : pageRows.map((r) => (
                    <tr key={r.id} className="border-b bg-slate-50">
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
            <span>Itens por página 10 ▾</span>
            <span>Itens {from}-{to} de {filtered.length} itens</span>
            <span className="flex gap-2">
              <button className="btn-ghost text-sm inline-flex items-center" disabled aria-label="Página anterior"><ChevronLeft size={15} /></button>
              <button className="btn-ghost text-sm inline-flex items-center" disabled aria-label="Próxima página"><ChevronRight size={15} /></button>
            </span>
          </div>
          <div className="flex justify-center mt-6 mb-6">
            <button onClick={() => setCrudOpen(true)} className="px-8 h-12 rounded-xl text-white font-semibold bg-blue-600 hover:bg-blue-700 inline-flex items-center gap-2" style={{ fontSize: 16 }}><Plus size={18} />Nova seção</button>
          </div>
        </div>

        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-md text-white text-sm shadow-xl" style={{ background: "#64748B" }}>
            Listando seções...
          </div>
        )}
        {crudOpen && (
          <CrudOverlay
            title="Seção de estoque"
            model="stockSections"
            columns={[{ key: "code", label: "Cód" }, { key: "name", label: "Nome da seção" }]}
            createLabel="Nova seção"
            fields={[{ key: "code", label: "Código" }, { key: "name", label: "Nome da seção" }]}
            onClose={() => setCrudOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
