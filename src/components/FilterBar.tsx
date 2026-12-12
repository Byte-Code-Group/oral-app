"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
/** Barra de filtros: os campos dividem o espaço igualmente. */
export default function FilterBar({ onSearch }: { onSearch: (q: string) => void }) {
  const [value, setValue] = useState("");
  function change(v: string) {
    setValue(v);
    onSearch(v);
  }
  return (
    <div className="filter-panel grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
      <span className="relative flex items-center">
        <Search size={16} className="absolute left-3 text-slate-400" aria-hidden="true" />
        <input value={value} onChange={(e) => change(e.target.value)} placeholder="Buscar registros..." aria-label="Buscar registros" className="input-box !pl-9" />
      </span>
      <button onClick={() => change("")} disabled={!value} className="btn-ghost w-full" title="Limpar filtro"><X size={15} />Limpar</button>
    </div>
  );
}
