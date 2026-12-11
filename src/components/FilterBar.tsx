
"use client";
import { Search, X } from "lucide-react";
/** Barra de filtros: os campos dividem o espaço igualmente. */
export default function FilterBar({ onSearch }: { onSearch: (q: string) => void }) {
  return (
    <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
      <span className="relative flex items-center">
        <Search size={16} className="absolute left-3 text-slate-400" aria-hidden="true" />
        <input onChange={(e) => onSearch(e.target.value)} placeholder="Buscar registros..." aria-label="Buscar registros" className="input-box w-full !pl-9" />
      </span>
      <select className="input-box w-full" aria-label="Filtrar por status"><option>Status: Todos</option><option>Ativo</option><option>Pendente</option><option>Pago</option><option>Cancelado</option></select>
      <button onClick={() => onSearch("")} className="btn-ghost text-sm inline-flex items-center justify-center gap-1.5 w-full" title="Limpar filtro"><X size={15} />Limpar</button>
    </div>
  );
}
