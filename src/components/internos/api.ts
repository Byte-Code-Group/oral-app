"use client";
/** Base das telas internas de BI, NPS e Painel de Atendimento:
 *  leitura paginada e escrita pela API CRUD, cálculo de NPS e de
 *  % da meta, e os indicadores automáticos calculados do ERP.
 *  Nada aqui inventa número: sem dado, o resultado é null/vazio. */
import { brl } from "@/lib/utils";
import { parseDecimalValue } from "@/lib/masks";

export type Row = Record<string, unknown> & { id: string };

async function jsonOrThrow(r: Response, fallback: string) {
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error || fallback);
  return j;
}

/** Busca todas as páginas (500 por vez, teto de 20 páginas) de um modelo. */
export async function fetchAll<T extends Row = Row>(model: string, params: Record<string, string> = {}): Promise<T[]> {
  const page = async (n: number) => {
    const qs = new URLSearchParams({ ...params, take: "500", page: String(n) });
    const r = await fetch(`/api/crud/${model}?${qs}`);
    return jsonOrThrow(r, `Não foi possível carregar ${model}.`) as Promise<{ rows: T[]; total: number }>;
  };
  const first = await page(1);
  const pages = Math.min(20, Math.ceil((first.total || 0) / 500));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
  return [first, ...rest].flatMap((j) => j.rows || []);
}

export async function createRow(model: string, body: Record<string, unknown>): Promise<Row> {
  const r = await fetch(`/api/crud/${model}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return (await jsonOrThrow(r, "Não foi possível salvar.")).row as Row;
}

export async function updateRow(model: string, id: string, body: Record<string, unknown>): Promise<Row> {
  const r = await fetch(`/api/crud/${model}?id=${encodeURIComponent(id)}`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return (await jsonOrThrow(r, "Não foi possível salvar.")).row as Row;
}

export async function deleteRow(model: string, id: string): Promise<void> {
  const r = await fetch(`/api/crud/${model}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  await jsonOrThrow(r, "Não foi possível excluir.");
}

export async function currentUnit(): Promise<{ id: string | null; name: string | null }> {
  const r = await fetch("/api/auth/unit");
  if (!r.ok) return { id: null, name: null };
  return r.json().catch(() => ({ id: null, name: null }));
}

export const num = (v: unknown): number => {
  const n = parseDecimalValue(v as number | string);
  return Number.isNaN(n) ? 0 : n;
};
export const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v));
/** "aaaa-mm" do mês atual, para o MonthInput. */
export const thisMonthISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export const monthParts = (iso: string) => {
  const m = /^(\d{4})-(\d{2})$/.exec(iso);
  return m ? { year: Number(m[1]), month: Number(m[2]) } : { year: new Date().getFullYear(), month: new Date().getMonth() + 1 };
};
export const monthLabel = (month: number, year: number) =>
  `${String(month).padStart(2, "0")}/${year}`;
/** Data ISO cai no mês/ano? Compara só a parte da data (sem fuso). */
export const inMonth = (iso: unknown, month: number, year: number) => {
  const m = /^(\d{4})-(\d{2})/.exec(str(iso));
  return !!m && Number(m[1]) === year && Number(m[2]) === month;
};
export const dayOf = (iso: unknown) => str(iso).slice(0, 10);

/* ---------------- NPS ---------------- */
export type NpsCalc = { total: number; promoters: number; neutrals: number; detractors: number; nps: number | null };
/** NPS das respostas de verdade: promotores 9–10, neutros 7–8, detratores 0–6. */
export function calcNps(scores: number[]): NpsCalc {
  const promoters = scores.filter((s) => s >= 9).length;
  const neutrals = scores.filter((s) => s >= 7 && s <= 8).length;
  const detractors = scores.filter((s) => s <= 6).length;
  const total = scores.length;
  return {
    total, promoters, neutrals, detractors,
    nps: total ? Math.round(((promoters - detractors) / total) * 100) : null,
  };
}
export const npsZone = (nps: number | null) =>
  nps === null ? "Sem respostas" : nps >= 75 ? "Excelente" : nps >= 50 ? "Muito bom" : nps >= 0 ? "Razoável" : "Crítico";

/* ---------------- BI ---------------- */
export type Indicator = Row & {
  name: string; slug: string; groupName: string; category?: string | null;
  unitMeasure: string; goal: unknown; maxGoal?: unknown;
  lowerIsBetter: boolean; autoSource?: string | null;
};
/** % da meta atingida (respeita "menor é melhor"); null sem meta ou sem valor. */
export function pctOfGoal(ind: Indicator, value: number | null): number | null {
  const goal = num(ind.goal);
  if (value === null || !goal) return null;
  if (ind.lowerIsBetter) return value <= 0 ? 100 : (goal / value) * 100;
  return (value / goal) * 100;
}
export function fmtValue(ind: Pick<Indicator, "unitMeasure" | "name">, value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  const unit = str(ind.unitMeasure);
  if (unit === "R$" || ind.name.trim().startsWith("R$")) return brl(value);
  if (unit === "%" || ind.name.trim().startsWith("%")) return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}
export const pctLabel = (p: number | null) =>
  p === null ? "—" : `${p.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% da meta`;

/** Fontes automáticas conhecidas: o indicador calcula do ERP no mês. */
export const AUTO_SOURCES: Record<string, string> = {
  receita_mes: "Receita paga no mês (Financeiro)",
  despesa_mes: "Despesa paga no mês (Financeiro)",
  novos_clientes: "Clientes cadastrados no mês",
  leads_mes: "Leads captados no mês",
  leads_convertidos: "Leads convertidos (total)",
  agendamentos_mes: "Agendamentos no mês",
  taxa_presenca: "% de presença nos agendamentos do mês",
  taxa_falta: "% de faltas nos agendamentos do mês",
  ticket_medio: "Ticket médio da receita paga no mês",
  nps_mes: "NPS das respostas do mês",
  recebiveis_aberto: "Parcelas a receber em aberto",
  inadimplencia: "Parcelas a receber vencidas em aberto",
};

export type AutoData = {
  txs: Row[]; clients: Row[]; leads: Row[]; appointments: Row[];
  installments: Row[]; npsScores: number[];
};
const PRESENT = ["Atendido", "Confirmado", "Em Atendimento", "Sala de Espera", "Chegou"];
/** Valor automático do indicador no mês, ou null quando a fonte não
 *  é conhecida / não há base para calcular (nunca chuta). */
export function autoValue(ind: Indicator, data: AutoData, month: number, year: number): number | null {
  const src = str(ind.autoSource).trim();
  if (!src || !(src in AUTO_SOURCES)) return null;
  const paidInMonth = (kind: string) => data.txs.filter((t) =>
    str(t.kind) === kind && str(t.status) === "Pago" && inMonth(t.paidDate ?? t.dueDate ?? t.createdAt, month, year));
  switch (src) {
    case "receita_mes": return paidInMonth("Receita").reduce((s, t) => s + num(t.amount), 0);
    case "despesa_mes": return paidInMonth("Despesa").reduce((s, t) => s + num(t.amount), 0);
    case "ticket_medio": {
      const r = paidInMonth("Receita");
      return r.length ? r.reduce((s, t) => s + num(t.amount), 0) / r.length : null;
    }
    case "novos_clientes": return data.clients.filter((c) => inMonth(c.createdAt, month, year)).length;
    case "leads_mes": return data.leads.filter((l) => inMonth(l.createdAt, month, year)).length;
    case "leads_convertidos": return data.leads.filter((l) => str(l.status) === "Convertido").length;
    case "agendamentos_mes": return data.appointments.filter((a) => inMonth(a.date, month, year)).length;
    case "taxa_presenca":
    case "taxa_falta": {
      const monthAppts = data.appointments.filter((a) => inMonth(a.date, month, year) && str(a.status) !== "Cancelado");
      if (!monthAppts.length) return null;
      const hits = monthAppts.filter((a) => src === "taxa_presenca" ? PRESENT.includes(str(a.status)) : str(a.status) === "Faltou").length;
      return (hits / monthAppts.length) * 100;
    }
    case "nps_mes": return calcNps(data.npsScores).nps;
    case "recebiveis_aberto":
      return data.installments.filter((i) => str(i.kind) === "Receber" && str(i.status) !== "Pago" && str(i.status) !== "Cancelado")
        .reduce((s, i) => s + num(i.remainingValue), 0);
    case "inadimplencia": {
      const today = new Date().toISOString().slice(0, 10);
      return data.installments.filter((i) => str(i.kind) === "Receber" && str(i.status) !== "Pago" && str(i.status) !== "Cancelado"
        && dayOf(i.dueDate) && dayOf(i.dueDate) < today).reduce((s, i) => s + num(i.remainingValue), 0);
    }
    default: return null;
  }
}
/** Carrega a base dos indicadores automáticos (unidade da sessão). */
export async function loadAutoData(month: number, year: number): Promise<AutoData> {
  const [txs, clients, leads, appointments, installments, responses] = await Promise.all([
    fetchAll("financialTransactions"), fetchAll("clients"), fetchAll("leads"),
    fetchAll("appointments"), fetchAll("installments"), fetchAll("npsResponses"),
  ]);
  return {
    txs, clients, leads, appointments, installments,
    npsScores: responses.filter((r) => inMonth(r.date, month, year)).map((r) => num(r.score)),
  };
}
