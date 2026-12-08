
"use client";
import { Search, X } from "lucide-react";
export default function FilterBar({ onSearch }: { onSearch: (q: string) => void }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap gap-2 items-center mb-4">
      <span className="text-sm text-slate-500">Utilize o filtro para buscar registros...</span>
      <span className="relative inline-flex items-center">
        <Search size={16} className="absolute left-3 text-slate-400" aria-hidden="true" />
        <input onChange={(e) => onSearch(e.target.value)} placeholder="Buscar..." className="input-box !w-64 !pl-9" />
      </span>
      <select className="input-box !w-40"><option>Status: Todos</option><option>Ativo</option><option>Pendente</option><option>Pago</option><option>Cancelado</option></select>
      <button onClick={() => onSearch("")} className="btn-ghost text-sm inline-flex items-center gap-1.5"><X size={15} />Limpar filtro</button>
    </div>
  );
}
