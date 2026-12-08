"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
import type { ClientRow } from "./NovoClienteForm";

export default function SelecionarClienteModal({ onClose, onSelect }: { onClose: () => void; onSelect: (c: ClientRow) => void }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  async function buscar() {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/crud/clients?q=${encodeURIComponent(q.trim())}&page=1`);
      const j = await r.json().catch(() => ({ rows: [] }));
      setRows(j.rows || []);
    } catch { setRows([]); }
    setLoading(false);
    setSearched(true);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center p-4 overflow-auto">
      <div className="bg-white rounded-xl w-full max-w-4xl my-10 p-8 md:p-10 relative">
        <button onClick={onClose} aria-label="Fechar" title="Fechar" className="absolute top-5 right-6 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={20} /></button>
        <h2 className="text-slate-900 font-light" style={{ fontSize: 32 }}>Selecionar Cliente</h2>
        <p className="text-slate-900 mt-6" style={{ fontSize: 18 }}>Informe NOME, CPF ou TELEFONE para pesquisar:</p>
        <div className="flex gap-3 mt-4">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") buscar(); }}
            placeholder="Digite aqui"
            className="flex-1 h-[55px] px-4 border border-gray-400 rounded-md outline-none focus:border-blue-600 text-gray-800"
          />
          <button onClick={buscar} disabled={!q.trim() || loading}
            className="h-[55px] px-6 rounded-md font-semibold flex items-center gap-2 disabled:opacity-50"
            style={{ background: "#2563EB", color: "#fff" }}>
            <Search size={18} aria-hidden="true" /> Buscar
          </button>
        </div>
        <div className="mt-6">
          {loading ? <p className="text-slate-500 text-center py-8">Carregando...</p>
          : !searched ? null
          : rows.length === 0 ? <p className="text-slate-500 text-center py-8">Nenhum cliente encontrado.</p>
          : (
            <table className="w-full text-sm">
              <thead className="table-head"><tr><th>Nome</th><th>CPF / CNPJ</th><th>Telefone</th><th>E-mail</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={String(r.id)} className="border-b hover:bg-blue-50 cursor-pointer" onClick={() => onSelect(r)}>
                    <td className="px-3 py-2.5">{String(r.name ?? "")}</td>
                    <td className="px-3 py-2.5">{String(r.cpfCnpj ?? "")}</td>
                    <td className="px-3 py-2.5">{String(r.phone ?? "")}</td>
                    <td className="px-3 py-2.5">{String(r.email ?? "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
