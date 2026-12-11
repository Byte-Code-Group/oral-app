
"use client";
import { Search, X } from "lucide-react";
export default function FilterBar({ onSearch }: { onSearch: (q: string) => void }) {
  return (
    <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3 flex flex-wrap gap-2 items-center mb-4">
      <span className="relative inline-flex items-center">
        <Search size={16} className="absolute left-3 text-slate-400" aria-hidden="true" />
        <input onChange={(e) => onSearch(e.target.value)} placeholder="Buscar registros..." aria-label="Buscar registros" className="input-box !w-64 !pl-9" />
      </span>
      <select className="input-box !w-40" aria-label="Filtrar por status"><option>Status: Todos</option><option>Ativo</option><option>Pendente</option><option>Pago</option><option>Cancelado</option></select>
      <button onClick={() => onSearch("")} className="btn-ghost text-sm inline-flex items-center gap-1.5" title="Limpar filtro"><X size={15} />Limpar</button>
    </div>
  );
}
