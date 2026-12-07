
"use client";
export default function FilterBar({ onSearch }: { onSearch: (q: string) => void }) {
  return (
    <div className="bg-gray-100 rounded p-3 flex flex-wrap gap-2 items-center mb-4">
      <span className="text-sm text-muted">Utilize o filtro para buscar registros...</span>
      <input onChange={(e) => onSearch(e.target.value)} placeholder="Buscar..." className="input-box !w-64" />
      <select className="input-box !w-40"><option>Status: Todos</option><option>Ativo</option><option>Pendente</option><option>Pago</option><option>Cancelado</option></select>
      <button onClick={() => onSearch("")} className="btn-ghost text-sm">Limpar filtro</button>
    </div>
  );
}
