"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import type { ClientRow } from "./NovoClienteForm";
import Drawer from "./Drawer";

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
    <Drawer title="Abre Paciente" subtitle="Informe nome, CPF ou telefone para pesquisar." onClose={onClose} wide>
      <div>
        <label className="block text-sm font-medium text-slate-700">Buscar paciente</label>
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
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
              <table className="w-full text-sm min-w-[420px]">
                <thead className="table-head"><tr><th>Nome</th><th>CPF / CNPJ</th><th>Telefone</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)} className="table-row border-b border-slate-100 last:border-0 hover:bg-blue-50 cursor-pointer" onClick={() => onSelect(r)}>
                      <td className="px-3 py-2.5">{String(r.name ?? "")}</td>
                      <td className="px-3 py-2.5">{String(r.cpfCnpj ?? "")}</td>
                      <td className="px-3 py-2.5">{String(r.phone ?? "")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
