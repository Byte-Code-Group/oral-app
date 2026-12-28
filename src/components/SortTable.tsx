"use client";
import type { SortValue } from "@/lib/sort";
import { useSort } from "./useSort";

/** `v` ordena e `show` aparece (ex.: data ISO mostrada em dd/mm/aaaa). */
export type Cell = string | number | null | undefined | { v: SortValue; show: React.ReactNode };

/** Tabela só de leitura com colunas ordenáveis, para as telas do servidor. */
export default function SortTable({ cols, rows, empty, className }: { cols: string[]; rows: Cell[][]; empty?: string; className?: string }) {
  const { th, apply } = useSort();
  const sorted = apply(rows, (r, k) => { const c = r[Number(k)]; return c && typeof c === "object" ? c.v : c; });
  return (
    <table className={`data-table ${className ?? ""}`}>
      <thead><tr>{cols.map((c, i) => th(String(i), c))}</tr></thead>
      <tbody>
        {rows.length === 0 && empty ? (
          <tr><td colSpan={cols.length} className="empty-cell">{empty}</td></tr>
        ) : sorted.map((r, i) => (
          <tr key={i}>{r.map((c, j) => <td key={j}>{c && typeof c === "object" ? c.show : c ?? "—"}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}
