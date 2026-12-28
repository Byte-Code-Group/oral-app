export type SortValue = string | number | boolean | null | undefined;

function norm(v: unknown): string | number | null {
  if (v === null || v === undefined || v === "" || v === "—") return null;
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return Number(v);
  const s = String(v);
  // Decimal do Prisma chega como texto ("1234.56").
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s;
}

/** Ordena sem mexer no array original; vazios ficam sempre no fim. */
export function sortBy<T>(rows: T[], get: (row: T) => unknown, dir: "asc" | "desc"): T[] {
  const sign = dir === "asc" ? 1 : -1;
  return rows
    .map((row) => ({ row, v: norm(get(row)) }))
    .sort((a, b) => {
      if (a.v === null || b.v === null) return a.v === b.v ? 0 : a.v === null ? 1 : -1;
      if (typeof a.v === "number" && typeof b.v === "number") return sign * (a.v - b.v);
      return sign * String(a.v).localeCompare(String(b.v), "pt-BR", { numeric: true, sensitivity: "base" });
    })
    .map((x) => x.row);
}
