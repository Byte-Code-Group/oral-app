"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import type { ClientRow } from "./NovoClienteForm";
import Drawer from "./Drawer";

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
    <Drawer title="Selecionar Cliente" subtitle="Informe nome, CPF ou telefone para pesquisar." onClose={onClose} wide>
      <div>
        <p className="text-sm text-slate-600 mb-3">Toque em um cliente da lista para abrir a ficha dele.</p>
        <div className="flex gap-3 mt-4">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") buscar(); }}
            placeholder="Digite aqui"
            className="flex-1 h-[55px] px-4 border border-gray-400 rounded-md outline-none focus:border-blue-600 text-gray-800"
          />
          <button onClick={buscar} disabled={!q.trim() || loading}
            className="btn-primary h-[55px] px-5 inline-flex items-center gap-2 disabled:opacity-50">
            <Search size={18} aria-hidden="true" /> Buscar
          </button>
        </div>
        <div className="mt-6">
          {loading ? <p className="text-slate-500 text-center py-8">Carregando...</p>
          : !searched ? null
          : rows.length === 0 ? <p className="text-slate-500 text-center py-8">Nenhum cliente encontrado.</p>
          : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
              <table className="w-full text-sm min-w-[480px]">
                <thead className="table-head"><tr><th>Nome</th><th>CPF / CNPJ</th><th>Telefone</th><th>E-mail</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)} className="table-row border-b border-slate-100 last:border-0 hover:bg-blue-50 cursor-pointer" onClick={() => onSelect(r)}>
                      <td className="px-3 py-2.5">{String(r.name ?? "")}</td>
                      <td className="px-3 py-2.5">{String(r.cpfCnpj ?? "")}</td>
                      <td className="px-3 py-2.5">{String(r.phone ?? "")}</td>
                      <td className="px-3 py-2.5">{String(r.email ?? "")}</td>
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
