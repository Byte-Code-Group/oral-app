"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Paginação numerada: 1, 2, 3... A seta de avançar só fica ativa
 *  quando existe próxima página. */
export default function Pagination({ page, totalPages, onPage }: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}) {
  const pages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let p = 1; p <= totalPages; p++) pages.push(p);
  } else {
    pages.push(1);
    if (page > 3) pages.push("…");
    for (let p = Math.max(2, page - 1); p <= Math.min(totalPages - 1, page + 1); p++) pages.push(p);
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
  }
  return (
    <div className="flex items-center gap-1.5" aria-label="Paginação">
      <button className="btn-icon border border-slate-200 bg-white disabled:opacity-40" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Página anterior" title="Anterior">
        <ChevronLeft size={16} />
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e-${i}`} className="px-1 text-slate-400 text-sm" aria-hidden="true">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p)}
            aria-label={`Página ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={`min-w-9 h-9 px-2.5 rounded-full text-sm font-semibold transition-colors ${p === page ? "bg-blue-600 text-white shadow-sm" : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-blue-700"}`}
          >
            {p}
          </button>
        ),
      )}
      <button className="btn-icon border border-slate-200 bg-white disabled:opacity-40" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Próxima página" title="Próxima">
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
