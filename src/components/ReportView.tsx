"use client";
import { useEffect, useRef, useState } from "react";
import { brl, fmtCell, fmtDate, isMoneyField, monthStartISO, monthEndISO } from "@/lib/utils";
import { parseDecimalValue, onlyDigits } from "@/lib/masks";
import { Printer, FileDown, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import DateInput from "./DateInput";
import { useSort } from "./useSort";
import { printSheet } from "@/lib/print";

export const REPORT_COLUMNS: Record<string, { key: string; label: string }[]> = {
  leads: [
    { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" },
    { key: "interest", label: "Interesse" }, { key: "status", label: "Status" }, { key: "createdAt", label: "Data" },
  ],
  appointments: [
    { key: "date", label: "Data" }, { key: "time", label: "Hora" }, { key: "clientName", label: "Cliente" },
    { key: "status", label: "Status" }, { key: "procedureName", label: "Procedimento" }, { key: "specialty", label: "Especialidade" },
  ],
  clients: [
    { key: "name", label: "Nome" }, { key: "cpfCnpj", label: "CPF / CNPJ" }, { key: "phone", label: "Telefone" },
    { key: "email", label: "E-mail" }, { key: "birthDate", label: "Nascimento" }, { key: "city", label: "Cidade" },
  ],
  financialTransactions: [
    { key: "description", label: "Descrição" }, { key: "kind", label: "Tipo" }, { key: "amount", label: "Valor" },
    { key: "payerPayee", label: "Cliente/Fornecedor" }, { key: "dueDate", label: "Vencimento" },
    { key: "paidDate", label: "Pagamento" }, { key: "status", label: "Status" },
  ],
  installments: [
    { key: "description", label: "Descrição" }, { key: "kind", label: "Tipo" }, { key: "totalValue", label: "Valor Total" },
    { key: "remainingValue", label: "Valor Restante" }, { key: "clientName", label: "Cliente" },
    { key: "supplierName", label: "Fornecedor" }, { key: "dueDate", label: "Vencimento" }, { key: "status", label: "Status" },
  ],
  smsCampaigns: [
    { key: "name", label: "Nome" }, { key: "message", label: "Mensagem" }, { key: "status", label: "Status" },
  ],
  users: [
    { key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }, { key: "unitNames", label: "Unidades" },
  ],
  stockProducts: [
    { key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "category", label: "Categoria" },
    { key: "quantity", label: "Qtd" }, { key: "price", label: "Preço" },
  ],
};

/** Campo de data usado pelo filtro de período, por modelo. Financeiro
 *  filtra por vencimento (é a data que o relatório promete), não cadastro. */
const DATE_FIELD: Record<string, string> = {
  leads: "createdAt",
  appointments: "date",
  clients: "createdAt",
  financialTransactions: "dueDate",
  installments: "dueDate",
  smsCampaigns: "createdAt",
  users: "createdAt",
  stockProducts: "createdAt",
};

type Row = Record<string, unknown>;
/**
 * Recorte próprio de cada relatório nomeado: o título deixa de ser só
 * enfeite — "Cobranças Vencidas" lista parcela vencida, "Aniversário"
 * lista quem faz aniversário no período, e assim por diante. Relatório
 * sem recorte lista a base da aba no período, com totais.
 */
const PRESETS: Record<string, { model?: string; note: string; test: (r: Row, ctx: { de: string; ate: string }) => boolean }> = {
  "Clientes em Débito": { model: "installments", note: "Parcelas a receber com saldo em aberto", test: (r) => r.kind === "Receber" && Number(r.remainingValue ?? 0) > 0 },
  "Controle Débito": { model: "installments", note: "Parcelas com saldo em aberto (receber e pagar)", test: (r) => Number(r.remainingValue ?? 0) > 0 },
  "Cobranças Vencidas": { model: "installments", note: "Parcelas vencidas e ainda em aberto", test: (r) => Number(r.remainingValue ?? 0) > 0 && (r.status === "Vencido" || (!!r.dueDate && String(r.dueDate).slice(0, 10) < new Date().toISOString().slice(0, 10) && r.status !== "Pago" && r.status !== "Cancelado")) },
  "Previsão Créditos": { model: "installments", note: "Parcelas a receber em aberto no período", test: (r) => r.kind === "Receber" && Number(r.remainingValue ?? 0) > 0 },
  "Aniversário Clientes": { model: "clients", note: "Clientes que fazem aniversário no mês do período", test: (r, ctx) => !!r.birthDate && String(r.birthDate).slice(5, 7) === (ctx.de || "").slice(5, 7) },
  "Novos Clientes": { model: "clients", note: "Clientes cadastrados no período", test: () => true },
  "Telefones Inválidos": { model: "clients", note: "Clientes com telefone ausente ou incompleto", test: (r) => { const d = onlyDigits(String(r.phone ?? "")); return d.length < 10 || d.length > 13; } },
  "Agendamentos Confirmados Pelo Bot": { note: "Agendamentos com status Confirmado no período", test: (r) => r.status === "Confirmado" },
  "Efetivações Agendamento CRC": { note: "Agendamentos atendidos no período", test: (r) => r.status === "Atendido" },
  "Controle Efetivações": { model: "appointments", note: "Agendamentos atendidos no período", test: (r) => r.status === "Atendido" },
  "Tratamentos Ativos": { model: "appointments", note: "Agendamentos em aberto no período", test: (r) => !["Atendido", "Cancelado", "Falta", "Faltou"].includes(String(r.status)) },
  "Tratamentos Concluídos": { model: "appointments", note: "Agendamentos atendidos no período", test: (r) => r.status === "Atendido" },
  "Controle Cancelamentos": { note: "Lançamentos cancelados no período", test: (r) => r.status === "Cancelado" },
  "Usuários Ativos": { note: "Usuários cadastrados no sistema", test: () => true },
};

function fmt(v: unknown, key?: string, label?: string): string {
  return fmtCell(v, key, label);
}

/** Busca todas as páginas (500 por vez): relatório não corta em silêncio. */
async function fetchAll(model: string): Promise<Row[]> {
  const page = async (n: number) => {
    const r = await fetch(`/api/crud/${model}?take=500&page=${n}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Não foi possível gerar o relatório. Tente novamente.");
    return j as { rows: Row[]; total: number };
  };
  const first = await page(1);
  const pages = Math.min(20, Math.ceil((first.total || 0) / 500));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
  return [first, ...rest].flatMap((j) => j.rows || []);
}

/** Relatório: período e busca filtram de verdade, recorte próprio quando
 *  o nome promete um, totais das colunas de valor e folha de impressão
 *  limpa (só o relatório vai para o papel). */
export default function ReportView({ block, model: tabModel }: { block: string; model: string }) {
  const preset = PRESETS[block];
  const model = preset?.model ?? tabModel;
  const columns = REPORT_COLUMNS[model] ?? REPORT_COLUMNS.leads;
  const [de, setDe] = useState(monthStartISO());
  const [ate, setAte] = useState(monthEndISO());
  const [busca, setBusca] = useState("");
  const [checked, setChecked] = useState<string[]>(columns.map((c) => c.key));
  const [rows, setRows] = useState<Row[]>([]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState<{ de: string; ate: string; busca: string } | null>(null);
  const [unitName, setUnitName] = useState("");
  const { th, apply } = useSort();
  const sheetRef = useRef<HTMLDivElement>(null);
  const sorted = apply(rows, (r, k) => r[k]);
  const nowStr = new Date().toLocaleString("pt-BR");

  useEffect(() => {
    fetch("/api/auth/unit").then((r) => r.json()).then((j) => setUnitName(j.name || "")).catch(() => {});
  }, []);

  function toggleCol(k: string) {
    setChecked((cs) => cs.includes(k) ? cs.filter((c) => c !== k) : [...cs, k]);
  }

  async function gerar() {
    setLoading(true);
    try {
      let all = await fetchAll(model);
      // Agendamento guarda o id do cliente: o relatório mostra o nome.
      if (model === "appointments") {
        const clients = await fetchAll("clients").catch(() => [] as Row[]);
        const nameById = new Map(clients.map((c) => [String(c.id), String(c.name ?? "")]));
        all = all.map((r) => ({ ...r, clientName: nameById.get(String(r.clientId)) ?? "" }));
      }
      const dateField = DATE_FIELD[model] ?? "createdAt";
      const from = de ? new Date(`${de}T00:00:00`).getTime() : null;
      const to = ate ? new Date(`${ate}T23:59:59`).getTime() : null;
      const q = busca.trim().toLowerCase();
      const filtered = all.filter((row) => {
        if (preset && !preset.test(row, { de, ate })) return false;
        const raw = row[dateField] ?? row.createdAt;
        if ((from !== null || to !== null) && raw) {
          const t = new Date(dateField === "date" || dateField === "dueDate" ? `${String(raw).slice(0, 10)}T12:00:00` : String(raw)).getTime();
          if (!Number.isNaN(t)) {
            if (from !== null && t < from) return false;
            if (to !== null && t > to) return false;
          }
        }
        if (q) {
          const hay = columns.map((c) => fmt(row[c.key], c.key, c.label)).join(" ").toLowerCase();
          const qDigits = q.replace(/\D/g, "");
          if (!hay.includes(q) && !(qDigits.length >= 3 && hay.replace(/\D/g, "").includes(qDigits))) return false;
        }
        return true;
      });
      setRows(filtered);
      setApplied({ de, ate, busca: busca.trim() });
      setDone(true);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha de conexão ao gerar o relatório. Tente novamente.", "err");
    } finally {
      setLoading(false);
    }
  }

  function downloadCsv() {
    const cols = columns.filter((c) => checked.includes(c.key));
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = cols.map((c) => esc(c.label)).join(";");
    const body = sorted.map((r) => cols.map((c) => esc(fmt(r[c.key], c.key, c.label))).join(";")).join("\r\n");
    const blob = new Blob([`﻿${header}\r\n${body}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${block.replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const shownCols = columns.filter((c) => checked.includes(c.key));
  const filtrosAplicados = applied
    ? `Período: ${fmtDate(applied.de) || "início"} até ${fmtDate(applied.ate) || "hoje"}${applied.busca ? ` | Busca: "${applied.busca}"` : ""} | ${rows.length} ${rows.length === 1 ? "registro" : "registros"}`
    : "";
  // Total das colunas de dinheiro/quantidade exibidas.
  const totals = new Map<string, number>();
  for (const c of shownCols) {
    if (["amount", "totalValue", "remainingValue", "total", "price", "value", "quantity"].includes(c.key)) {
      totals.set(c.key, sorted.reduce((acc, r) => acc + (parseDecimalValue(r[c.key]) || 0), 0));
    }
  }

  return (
    <div>
      <div className="flex flex-col lg:flex-row gap-5 items-start no-print">
        <div className="w-full lg:w-[270px] shrink-0 card p-5 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
            <label className="field-label">De <DateInput wrapClassName="mt-1.5" value={de} onChange={setDe} /></label>
            <label className="field-label">Até <DateInput wrapClassName="mt-1.5" value={ate} onChange={setAte} /></label>
          </div>
          <label className="field-label">Buscar
            <input className="input-box mt-1.5" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Texto em qualquer coluna..." />
          </label>
          <button onClick={gerar} disabled={loading} className="btn-primary w-full">
            <RefreshCw size={16} aria-hidden="true" />{loading ? "Gerando..." : "Gerar"}
          </button>
          {preset && <p className="text-xs text-slate-500">{preset.note}.</p>}
        </div>

        <div className="flex-1 min-w-0 w-full">
          <h3 className="card-title mb-2">Colunas do relatório</h3>
          <div className="border border-slate-200/80 rounded-card overflow-hidden max-h-[420px] overflow-y-auto bg-white">
            {columns.map((c, i) => (
              <label key={c.key} className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer ${i % 2 === 1 ? "bg-slate-50/60" : "bg-white"}`}>
                <input type="checkbox" checked={checked.includes(c.key)} onChange={() => toggleCol(c.key)} />
                {c.label}
              </label>
            ))}
          </div>
          {!done && <p className="empty-state">Ajuste os filtros e clique em Gerar para montar o relatório.</p>}
        </div>
      </div>

      {done && (
        <div className="mt-8">
          <div className="flex justify-end items-center gap-3 mb-3 text-sm flex-wrap text-slate-500 no-print">
            <button onClick={() => printSheet(sheetRef.current, `Relatório ${block}`)} className="btn-ghost"><Printer size={15} />Imprimir</button>
            <button onClick={downloadCsv} className="btn-ghost"><FileDown size={15} />Download CSV</button>
          </div>
          {/* Folha do relatório: é só isto que vai para o papel. */}
          <div ref={sheetRef} className="print-area card p-6 sm:p-8">
            <header className="flex items-center gap-3 pb-4 border-b-2 border-[var(--brand)]">
              <span className="logo w-10 h-10 rounded-[10px] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-lg">O</span>
              <span>
                <span className="block font-bold text-slate-900 leading-tight">Oraldents</span>
                <span className="block text-xs text-slate-500">{unitName || "Gestão odontológica"}</span>
              </span>
              <span className="ml-auto text-right print-meta text-xs text-slate-500">
                Gerado em {nowStr}
                <span className="block">{rows.length} {rows.length === 1 ? "registro" : "registros"}</span>
              </span>
            </header>
            <h2 className="print-title text-xl font-bold text-slate-900 mt-6">Relatório {block}</h2>
            <p className="print-meta text-sm text-slate-600 mt-1">{filtrosAplicados}{preset ? ` | ${preset.note}` : ""}</p>
            {rows.length === 0 ? (
              <p className="empty-state">Nenhum registro encontrado para os filtros aplicados.</p>
            ) : (
              <div className="table-wrap mt-5">
                <table className="data-table min-w-[560px]">
                  <thead><tr>{shownCols.map((c) => th(c.key, c.label))}</tr></thead>
                  <tbody>
                    {sorted.map((r, i) => (
                      <tr key={i} className={i % 2 === 1 ? "bg-slate-50/60" : undefined}>
                        {shownCols.map((c) => <td key={c.key}>{fmt(r[c.key], c.key, c.label)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                  {totals.size > 0 && (
                    <tfoot>
                      <tr className="font-semibold text-slate-900">
                        {shownCols.map((c, i) => (
                          <td key={c.key} className="border-t-2 border-[var(--brand)]">
                            {totals.has(c.key)
                              ? (c.key === "quantity" ? totals.get(c.key)!.toLocaleString("pt-BR") : brl(totals.get(c.key)!))
                              : i === 0 ? "Total" : ""}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
