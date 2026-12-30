import { fmtCep, fmtCnpj, fmtCpf, fmtCpfCnpj, fmtCro, fmtPhone, fmtTime24, parseDecimalValue } from "./masks";

export function brl(v: number | string): string {
  const n = parseDecimalValue(v);
  if (Number.isNaN(n)) return "R$ 0,00";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");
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
/** "08/12/2026" -> "2026-12-08"; vazio, incompleta ou inexistente (31/02) -> "". */
export function brToISO(text: string): string {
  const m = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m || Number(m[3]) < 1900) return "";
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : "";
}
/** Põe as barras enquanto digita; aceita "1/2/2026" e data ISO colada. */
export function maskDateBR(text: string): string {
  if (ISO_DATE.test(text)) return fmtDate(text);
  const [d = "", m, ...y] = text.split("/");
  const padded = m === undefined ? d : `${d.padStart(2, "0")}${y.length ? m.padStart(2, "0") : m}${y.join("")}`;
  const n = padded.replace(/\D/g, "").slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join("/");
}

const MONEY_KEY = /(valor|value|total|preco|price|saldo|debito|credito|vl|amount|custo|desconto|receita|lucro|parcela|mensalidade|taxa|juros|multa|fatura|pagamento|recebimento|orcamento|comissao|repasse|honorario|entrada|saida)/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

/** Campo de dinheiro pelo nome da coluna/rótulo (Valor, Preço, Total...). */
export function isMoneyField(key?: string, label?: string): boolean {
  return MONEY_KEY.test(`${key ?? ""} ${label ?? ""}`);
}

/** Formata o valor de uma célula de tabela para exibição:
 *  - data ISO -> dd/mm/aaaa; hora -> 24h (08:00, 20:00, nunca AM/PM)
 *  - CPF/CNPJ, telefone, CEP e CRO com a pontuação, mesmo gravados só
 *    com dígitos (registro antigo aparece formatado sem precisar reeditar)
 *  - coluna de dinheiro (Valor, Total, Preço, Saldo...) -> R$ 0,00
 *    (aceita número ou string numérica, como Decimal do Prisma)
 *  - quantidade -> milhar pt-BR (1.000)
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
  const k = (key ?? "").toLowerCase();
  const l = (label ?? "").toLowerCase();
  if (typeof v === "string") {
    if (k === "cpfcnpj" || l.includes("cpf / cnpj")) return fmtCpfCnpj(v);
    if (k === "cnpj" || l === "cnpj") return fmtCnpj(v);
    if (k.endsWith("cpf") || l === "cpf") return fmtCpf(v);
    if (k.includes("phone") || l.includes("telefone")) return fmtPhone(v);
    if (k.endsWith("cep") || l === "cep") return fmtCep(v);
    if (k === "time" || l === "hora") return fmtTime24(v);
    if (k === "cro" || l === "cro") return fmtCro(v);
  }
  if ((k === "quantity" || l === "qtd" || l === "quantidade") && !Number.isNaN(Number(v))) {
    return Number(v).toLocaleString("pt-BR");
  }
  const isMoney = isMoneyField(key, label);
  if (isMoney) {
    // Aceita número, Decimal do Prisma ("89.90000000000001") e texto pt-BR.
    const n = parseDecimalValue(v);
    if (!Number.isNaN(n)) return brl(n);
  }
  return String(v);
}
export function todayBR(): string { return new Date().toLocaleDateString("pt-BR"); }
export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Períodos relativos a hoje — telas nunca devem ter mês/ano fixos no código. */
const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export function currentMonthName(): string { return MONTH_NAMES[new Date().getMonth()]; }
export function currentYear(): number { return new Date().getFullYear(); }
export function currentMonth(): number { return new Date().getMonth() + 1; }
/** "12/2026" do mês atual. */
export function currentPeriodBR(): string {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function todayISO(): string { return isoLocal(new Date()); }
export function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return isoLocal(d);
}
export function monthStartISO(monthsAgo = 0): string {
  const d = new Date();
  return isoLocal(new Date(d.getFullYear(), d.getMonth() - monthsAgo, 1));
}
export function monthEndISO(): string {
  const d = new Date();
  return isoLocal(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}
export function daysAgoBR(days: number): string { return fmtDate(daysAgoISO(days)); }
