"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
/** Barra de busca: o campo ocupa a linha e o Limpar fica do tamanho do texto. */
export default function FilterBar({ onSearch }: { onSearch: (q: string) => void }) {
  const [value, setValue] = useState("");
  function change(v: string) {
    setValue(v);
    onSearch(v);
  }
  return (
    <div className="filter-panel flex gap-3 mb-4">
      <span className="relative flex items-center flex-1 min-w-0">
        <Search size={16} className="absolute left-3 text-slate-400" aria-hidden="true" />
        <input value={value} onChange={(e) => change(e.target.value)} placeholder="Buscar registros..." aria-label="Buscar registros" className="input-box !pl-9" />
      </span>
      <button onClick={() => change("")} disabled={!value} className="btn-ghost shrink-0" title="Limpar filtro"><X size={15} />Limpar</button>
    </div>
  );
}
