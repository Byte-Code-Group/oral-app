"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
import type { ClientRow } from "./NovoClienteForm";

/** Modal "Abre Paciente": cabeçalho azul, busca única, lista resultados. */
export default function PatientSearchModal({ onClose, onSelect }: { onClose: () => void; onSelect: (c: ClientRow) => void }) {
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
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full overflow-hidden shadow-2xl" style={{ maxWidth: 620 }}>
        <div className="bg-blue-600 text-white px-5 py-3 flex items-center justify-between">
          <span className="font-bold" style={{ fontSize: 16 }}>Abre Paciente</span>
          <button onClick={onClose} className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-white hover:bg-white/15" aria-label="Fechar" title="Fechar"><X size={18} /></button>
        </div>
        <div className="p-5">
          <label className="block text-gray-800" style={{ fontSize: 15 }}>Informe NOME, CPF ou TELEFONE para pesquisar:</label>
          <div className="flex gap-2 mt-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") buscar(); }}
              className="flex-1 h-[45px] px-3 border border-gray-300 rounded-md outline-none focus:border-blue-600 text-gray-800"
              placeholder="Digite aqui"
            />
            <button onClick={buscar} disabled={!q.trim() || loading} className="btn-primary disabled:opacity-50 inline-flex items-center gap-2"><Search size={16} />Buscar</button>
          </div>
          <div className="mt-4">
            {loading ? <p className="text-slate-500 text-center py-6">Carregando...</p>
            : !searched ? null
            : rows.length === 0 ? <p className="text-slate-500 text-center py-6">Nenhum paciente encontrado.</p>
            : (
              <table className="w-full text-sm">
                <thead className="table-head"><tr><th>Nome</th><th>CPF / CNPJ</th><th>Telefone</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)} className="border-b hover:bg-blue-50 cursor-pointer" onClick={() => onSelect(r)}>
                      <td className="px-3 py-2.5">{String(r.name ?? "")}</td>
                      <td className="px-3 py-2.5">{String(r.cpfCnpj ?? "")}</td>
                      <td className="px-3 py-2.5">{String(r.phone ?? "")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
