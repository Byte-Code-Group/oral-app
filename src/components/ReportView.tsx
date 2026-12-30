"use client";
import { useState } from "react";
import { fmtCell, fmtDate, monthStartISO, monthEndISO } from "@/lib/utils";
import { Printer, FileDown, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import DateInput from "./DateInput";
import { useSort } from "./useSort";

export const REPORT_COLUMNS: Record<string, { key: string; label: string }[]> = {
  leads: [
    { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" },
    { key: "interest", label: "Interesse" }, { key: "status", label: "Status" }, { key: "createdAt", label: "Data" },
  ],
  appointments: [
    { key: "time", label: "Hora" }, { key: "status", label: "Status" }, { key: "procedureName", label: "Procedimento" },
    { key: "specialty", label: "Especialidade" }, { key: "date", label: "Data" },
  ],
  clients: [
    { key: "name", label: "Nome" }, { key: "cpfCnpj", label: "CPF / CNPJ" }, { key: "phone", label: "Telefone" },
    { key: "email", label: "E-mail" }, { key: "city", label: "Cidade" },
  ],
  financialTransactions: [
    { key: "description", label: "Descrição" }, { key: "kind", label: "Tipo" }, { key: "amount", label: "Valor" },
    { key: "payerPayee", label: "Cliente/Fornecedor" }, { key: "status", label: "Status" },
  ],
  smsCampaigns: [
    { key: "name", label: "Nome" }, { key: "message", label: "Mensagem" }, { key: "status", label: "Status" },
  ],
  users: [
    { key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" },
  ],
  stockProducts: [
    { key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "category", label: "Categoria" },
    { key: "quantity", label: "Qtd" }, { key: "price", label: "Preço" },
  ],
};

/** Campo de data usado pelo filtro de período, por modelo. */
const DATE_FIELD: Record<string, string> = {
  leads: "createdAt",
  appointments: "date",
  clients: "createdAt",
  financialTransactions: "createdAt",
  smsCampaigns: "createdAt",
  users: "createdAt",
  stockProducts: "createdAt",
};

function fmt(v: unknown, key?: string, label?: string): string {
  return fmtCell(v, key, label);
}

/** Relatório genérico: período e busca filtram de verdade sobre os
 *  registros carregados; as colunas exibidas são as marcadas. */
export default function ReportView({ block, model }: { block: string; model: string }) {
  const columns = REPORT_COLUMNS[model] ?? REPORT_COLUMNS.leads;
  const [de, setDe] = useState(monthStartISO());
  const [ate, setAte] = useState(monthEndISO());
  const [busca, setBusca] = useState("");
  const [checked, setChecked] = useState<string[]>(columns.map((c) => c.key));
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState<{ de: string; ate: string; busca: string } | null>(null);
  const { th, apply } = useSort();
  const sorted = apply(rows, (r, k) => r[k]);
  const nowStr = new Date().toLocaleString("pt-BR");

  function toggleCol(k: string) {
    setChecked((cs) => cs.includes(k) ? cs.filter((c) => c !== k) : [...cs, k]);
  }

  async function gerar() {
    setLoading(true);
    try {
      const r = await fetch(`/api/crud/${model}?take=500`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        toast(j.error || "Não foi possível gerar o relatório. Tente novamente.", "err");
        return;
      }
      const dateField = DATE_FIELD[model] ?? "createdAt";
      const from = de ? new Date(`${de}T00:00:00`).getTime() : null;
      const to = ate ? new Date(`${ate}T23:59:59`).getTime() : null;
      const q = busca.trim().toLowerCase();
      const filtered = ((j.rows || []) as Record<string, unknown>[]).filter((row) => {
        const raw = row[dateField];
        if ((from !== null || to !== null) && raw) {
          // "date" é só o dia (gravado à meia-noite UTC): meio-dia local evita trocar de dia pelo fuso.
          const t = new Date(dateField === "date" ? `${String(raw).slice(0, 10)}T12:00:00` : String(raw)).getTime();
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
    } catch {
      toast("Falha de conexão ao gerar o relatório. Tente novamente.", "err");
    } finally {
      setLoading(false);
    }
  }

  function downloadXls() {
    const cols = columns.filter((c) => checked.includes(c.key));
    const header = cols.map((c) => c.label).join(";");
    const body = sorted.map((r) => cols.map((c) => fmt(r[c.key], c.key, c.label).replace(/;/g, ",")).join(";")).join("\n");
    const blob = new Blob([`﻿${header}\n${body}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${block.replace(/\s+/g, "_")}.xls`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const shownCols = columns.filter((c) => checked.includes(c.key));
  const filtrosAplicados = applied
    ? `Período: ${fmtDate(applied.de) || "início"} até ${fmtDate(applied.ate) || "hoje"}${applied.busca ? ` | Busca: "${applied.busca}"` : ""} | ${rows.length} ${rows.length === 1 ? "registro" : "registros"}`
    : "";

  return (
    <div>
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* painel de filtros */}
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
        </div>

        {/* checklist de colunas */}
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
          <div className="card text-center py-5 px-3">
            <span className="page-title">Relatório {block}</span>
          </div>
          <div className="card p-5 mt-3">
            <strong className="card-title">Filtros aplicados</strong>
            <p className="text-sm text-slate-600 mt-1">{filtrosAplicados}</p>
          </div>
          <div className="flex justify-end items-center gap-3 mt-3 text-sm flex-wrap text-slate-500">
            <span>Gerado em {nowStr}</span>
            <button onClick={() => window.print()} className="btn-ghost"><Printer size={15} />Imprimir</button>
            <button onClick={downloadXls} className="btn-ghost"><FileDown size={15} />Download XLS</button>
          </div>
          {rows.length === 0 ? (
            <p className="empty-state">Nenhum registro encontrado para os filtros aplicados.</p>
          ) : (
            <div className="table-wrap mt-4 ">
              <table className="data-table min-w-[560px]">
                <thead><tr>{shownCols.map((c) => th(c.key, c.label))}</tr></thead>
                <tbody>
                  {sorted.map((r, i) => (
                    <tr key={i} className={i % 2 === 1 ? "bg-slate-50/60" : undefined}>
                      {shownCols.map((c) => <td key={c.key}>{fmt(r[c.key], c.key, c.label)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
