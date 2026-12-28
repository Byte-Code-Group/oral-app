"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { sortBy } from "@/lib/sort";

/** Ordenação de tabela: `th` monta o cabeçalho clicável e `apply` ordena
 *  as linhas (antes de paginar). Sem clique, vale a ordem original. */
export function useSort(onChange?: () => void) {
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  function th(key: string, label: string) {
    const dir = sort?.key === key ? sort.dir : null;
    const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ChevronsUpDown;
    return (
      <th key={key} aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}>
        <button type="button" className="th-sort" title={`Ordenar por ${label}`} onClick={() => { setSort({ key, dir: dir === "asc" ? "desc" : "asc" }); onChange?.(); }}>
          {label}<Icon size={13} className={dir ? "text-blue-600" : "opacity-50"} aria-hidden="true" />
        </button>
      </th>
    );
  }
  function apply<T>(rows: T[], get: (row: T, key: string) => unknown): T[] {
    return sort ? sortBy(rows, (r) => get(r, sort.key), sort.dir) : rows;
  }
  return { sort, th, apply };
}
