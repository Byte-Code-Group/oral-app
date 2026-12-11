
export function brl(v: number | string): string {
  const n = typeof v === "string" ? Number(v) : v;
  if (Number.isNaN(n)) return "R$ 0,00";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
/** Data sempre em dd/mm/aaaa. Usa só a parte da data (sem fuso):
 *  "2026-12-08" ou "2026-12-08T00:00:00.000Z" viram 08/12/2026 — sem
 *  o erro de um dia a menos que `new Date(...).toLocaleDateString`
 *  causa com datas sem hora em fuso UTC-3. */
export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  if (typeof d === "string") {
    const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("pt-BR");
  }
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR");
}

const MONEY_KEY = /(valor|value|total|preco|price|saldo|debito|credito|vl|amount|custo|desconto|receita|lucro|parcela|mensalidade|taxa|juros|multa|fatura|pagamento|recebimento|orcamento|comissao|repasse|honorario|entrada|saida)/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

/** Formata o valor de uma célula de tabela para exibição:
 *  - data ISO -> dd/mm/aaaa
 *  - coluna de dinheiro (Valor, Total, Preço, Saldo...) -> R$ 0,00
 *    (aceita número ou string numérica, como Decimal do Prisma)
 *  - booleano -> Sim/Não
 *  - objeto com nome -> nome */
export function fmtCell(v: unknown, key?: string, label?: string): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "Sim" : "Não";
  if (typeof v === "object") {
    if (v instanceof Date) return fmtDate(v);
    const d = v as { name?: string };
    return d.name ?? JSON.stringify(v);
  }
  if (typeof v === "string" && ISO_DATE.test(v)) return fmtDate(v);
  const isMoney = MONEY_KEY.test(`${key ?? ""} ${label ?? ""}`);
  if (isMoney) {
    const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
    if (!Number.isNaN(n)) return brl(n);
  }
  return String(v);
}
export function todayBR(): string { return new Date().toLocaleDateString("pt-BR"); }
export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
