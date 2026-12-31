"use client";
import { toast } from "@/lib/toast";

/** Base comum de Convênio e Financeiro: leitura paginada e escrita pela
 *  API CRUD, com erro sempre avisado (nada falha em silêncio). */

export type Row = Record<string, unknown> & { id: string };

export type Agreement = Row & {
  name: string; kind: string; status: string; value: unknown;
  clientName?: string | null; dueDate?: string | null; paidDate?: string | null;
  notes?: string | null; sourceBlock?: string | null; createdAt?: string;
};
export type Installment = Row & {
  description: string; totalValue: unknown; remainingValue: unknown;
  dueDate?: string | null; paidDate?: string | null; status: string; kind: string;
  clientName?: string | null; supplierName?: string | null; agreementName?: string | null;
  recurrenceId?: string | null; installmentNumber?: number | null; totalInstallments?: number | null;
  accountId?: string | null; notes?: string | null;
  sourceBlock?: string | null; createdAt?: string; updatedAt?: string;
};
export type Tx = Row & {
  kind: string; description: string; amount: unknown; status: string;
  payerPayee?: string | null; dueDate?: string | null; paidDate?: string | null;
  accountId?: string | null; category?: string | null; sourceBlock?: string | null; createdAt?: string;
};
export type Account = Row & {
  name: string; kind: string; bank?: string | null; agency?: string | null;
  accountNumber?: string | null; description?: string | null;
};
export type Client = Row & { name: string; phone?: string | null; agreement?: string | null };
export type Lead = Row & {
  name: string; phone?: string | null; origin?: string | null; interest?: string | null;
  status: string; notes?: string | null; convertedClientId?: string | null; createdAt?: string;
};
export type Appointment = Row & {
  date: string; time: string; clientId?: string | null; professionalId?: string | null;
  specialty?: string | null; procedureName?: string | null; status: string; notes?: string | null;
};

export const num = (v: unknown) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};
export const norm = (s: unknown) =>
  String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export const isoDay = (v: unknown) => (typeof v === "string" && v ? v.slice(0, 10) : "");
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const currentMonth = () => today().slice(0, 7);
export const monthLabel = (ym: string) => {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split("-");
  return `${m}/${y}`;
};
export function addMonthsISO(iso: string, months: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
  const day = Math.min(d || 1, last);
  return `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
export const daysLate = (due: unknown) => {
  const d = isoDay(due);
  if (!d) return 0;
  const diff = Math.floor((Date.parse(today()) - Date.parse(d)) / 86400000);
  return diff > 0 ? diff : 0;
};
export const inMonth = (v: unknown, ym: string) => isoDay(v).startsWith(ym);
export const isPaid = (r: { status?: unknown; paidDate?: unknown }) =>
  norm(r.status) === "pago" || !!isoDay(r.paidDate);
export const isCancelled = (r: { status?: unknown }) => norm(r.status).startsWith("cancel");
export const isOpenInstallment = (i: Installment) =>
  !isCancelled(i) && !isPaid(i) && num(i.remainingValue) > 0;
export const isOverdueInstallment = (i: Installment) =>
  isOpenInstallment(i) && !!isoDay(i.dueDate) && isoDay(i.dueDate) < today();
export const mentions = (text: unknown, ...words: string[]) => {
  const t = norm(text);
  return words.some((w) => t.includes(norm(w)));
};
export const isDentalvidas = (...texts: unknown[]) => mentions(texts.filter(Boolean).join(" "), "dentalvidas");
export const isOralvidas = (...texts: unknown[]) => mentions(texts.filter(Boolean).join(" "), "oralvidas");
export const isConvenioText = (...texts: unknown[]) =>
  mentions(texts.filter(Boolean).join(" "), "dentalvidas", "oralvidas", "convenio", "operadora");

/** Busca todas as páginas (500 por vez) de um modelo da API CRUD. */
export async function fetchAll<T extends Row = Row>(
  model: string,
  params: Record<string, string> = {}
): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 40; page++) {
    const qs = new URLSearchParams({ ...params, take: "500", page: String(page) });
    const r = await fetch(`/api/crud/${model}?${qs}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Não foi possível carregar ${model}.`);
    const rows = (j.rows || []) as T[];
    out.push(...rows);
    if (rows.length < 500 || out.length >= Number(j.total ?? out.length)) break;
  }
  return out;
}

async function write(model: string, method: "POST" | "PUT" | "DELETE", body?: Record<string, unknown>, id?: string) {
  const r = await fetch(`/api/crud/${model}${id ? `?id=${encodeURIComponent(id)}` : ""}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Não foi possível salvar. Confira os campos e tente novamente.");
  return j.row as Row;
}
export const create = (model: string, body: Record<string, unknown>) => write(model, "POST", body);
export const update = (model: string, id: string, body: Record<string, unknown>) => write(model, "PUT", body, id);
export const remove = (model: string, id: string) => write(model, "DELETE", undefined, id);

/** Roda uma ação avisando sucesso/erro; devolve true se gravou. */
export async function act(fn: () => Promise<unknown>, okMsg: string): Promise<boolean> {
  try {
    await fn();
    toast(okMsg);
    return true;
  } catch (e) {
    toast(e instanceof Error ? e.message : "Falha de conexão. Tente novamente.", "err");
    return false;
  }
}

/** Valor já pago da parcela: total − restante (parcial conta o que entrou). */
export const installmentPaidAmount = (i: Installment) => {
  if (isCancelled(i)) return 0;
  const total = num(i.totalValue);
  if (isPaid(i)) return total;
  return Math.max(0, Math.round((total - num(i.remainingValue)) * 100) / 100);
};
/** Valor pago com sinal p/ saldo/extrato: Receber entra, Pagar sai. */
export const installmentSignedPaidAmount = (i: Installment) =>
  (norm(i.kind) === "pagar" ? -1 : 1) * installmentPaidAmount(i);

/** Baixa total da parcela: pago hoje (ou na data dada), restante zerado.
 *  Conta escolhida grava accountId (vazio limpa o vínculo). */
export const baixarParcela = (i: Installment, paidDate = today(), accountId = "") =>
  update("installments", i.id, {
    status: "Pago", paidDate, remainingValue: 0, accountId: accountId || null,
  });

/** Pagamento parcial: abate do restante; zerou, vira Pago. Conta grava accountId. */
export async function pagarParcial(i: Installment, valor: number, paidDate = today(), accountId = "") {
  const restante = Math.max(0, Math.round((num(i.remainingValue) - valor) * 100) / 100);
  return update("installments", i.id, {
    remainingValue: restante,
    status: restante === 0 ? "Pago" : i.status === "Vencido" ? "Vencido" : "Pendente",
    accountId: accountId || null,
    ...(restante === 0 ? { paidDate } : {}),
  });
}

/** Gera N parcelas mensais iguais a partir de um total (última absorve o resto). */
export async function gerarParcelas(opts: {
  description: string; total: number; parcelas: number; firstDue: string;
  kind: "Receber" | "Pagar"; clientName?: string; supplierName?: string;
  agreementName?: string; sourceBlock?: string; recurrenceId?: string;
}) {
  const n = Math.max(1, Math.min(60, Math.floor(opts.parcelas)));
  const each = Math.floor((opts.total / n) * 100) / 100;
  const created: Row[] = [];
  for (let k = 0; k < n; k++) {
    const value = k === n - 1 ? Math.round((opts.total - each * (n - 1)) * 100) / 100 : each;
    created.push(await create("installments", {
      description: n > 1 ? `${opts.description} (${k + 1}/${n})` : opts.description,
      totalValue: value,
      remainingValue: value,
      dueDate: addMonthsISO(opts.firstDue, k),
      status: "Pendente",
      kind: opts.kind,
      installmentNumber: k + 1,
      totalInstallments: n,
      ...(opts.clientName ? { clientName: opts.clientName } : {}),
      ...(opts.supplierName ? { supplierName: opts.supplierName } : {}),
      ...(opts.agreementName ? { agreementName: opts.agreementName } : {}),
      ...(opts.sourceBlock ? { sourceBlock: opts.sourceBlock } : {}),
      ...(opts.recurrenceId ? { recurrenceId: opts.recurrenceId } : {}),
    }));
  }
  return created;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = "﻿" + [headers, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
