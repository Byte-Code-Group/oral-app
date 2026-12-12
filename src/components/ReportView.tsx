"use client";
import { useState } from "react";
import { fmtCell, fmtDate, monthStartISO, monthEndISO } from "@/lib/utils";
import { Printer, FileDown, RefreshCw } from "lucide-react";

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
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState<{ de: string; ate: string; busca: string } | null>(null);
  const nowStr = new Date().toLocaleString("pt-BR");

  function toggleCol(k: string) {
    setChecked((cs) => cs.includes(k) ? cs.filter((c) => c !== k) : [...cs, k]);
  }

  async function gerar() {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/crud/${model}?take=500`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(j.error || "Não foi possível gerar o relatório. Tente novamente.");
        return;
      }
      const dateField = DATE_FIELD[model] ?? "createdAt";
      const from = de ? new Date(`${de}T00:00:00`).getTime() : null;
      const to = ate ? new Date(`${ate}T23:59:59`).getTime() : null;
      const q = busca.trim().toLowerCase();
      const filtered = ((j.rows || []) as Record<string, unknown>[]).filter((row) => {
        const raw = row[dateField];
        if ((from !== null || to !== null) && raw) {
          const t = new Date(String(raw)).getTime();
          if (!Number.isNaN(t)) {
            if (from !== null && t < from) return false;
            if (to !== null && t > to) return false;
          }
        }
        if (q) {
          const hay = columns.map((c) => fmt(row[c.key], c.key, c.label)).join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      setRows(filtered);
      setApplied({ de, ate, busca: busca.trim() });
      setDone(true);
    } catch {
      setError("Falha de conexão ao gerar o relatório. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  function downloadXls() {
    const cols = columns.filter((c) => checked.includes(c.key));
    const header = cols.map((c) => c.label).join(";");
    const body = rows.map((r) => cols.map((c) => fmt(r[c.key], c.key, c.label).replace(/;/g, ",")).join(";")).join("\n");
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
        <div className="w-full lg:w-[270px] shrink-0 card p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-medium text-slate-700">De <input type="date" className="input-box mt-1 w-full" value={de} onChange={(e) => setDe(e.target.value)} /></label>
            <label className="block text-sm font-medium text-slate-700">Até <input type="date" className="input-box mt-1 w-full" value={ate} onChange={(e) => setAte(e.target.value)} /></label>
          </div>
          <label className="block text-sm font-medium text-slate-700">Buscar
            <input className="input-box mt-1 w-full" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Texto em qualquer coluna..." />
          </label>
          <button onClick={gerar} disabled={loading} className="btn-primary w-full inline-flex items-center justify-center gap-2 disabled:opacity-60">
            <RefreshCw size={16} aria-hidden="true" />{loading ? "Gerando..." : "Gerar"}
          </button>
          {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</p>}
        </div>

        {/* checklist de colunas */}
        <div className="flex-1 min-w-0 w-full">
          <h3 className="font-semibold text-slate-900 mb-2">Colunas do relatório</h3>
          <div className="border border-slate-200/80 rounded-2xl overflow-hidden max-h-[420px] overflow-y-auto bg-white">
            {columns.map((c, i) => (
              <label key={c.key} className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer ${i % 2 === 1 ? "bg-blue-50/60" : "bg-white"}`}>
                <input type="checkbox" checked={checked.includes(c.key)} onChange={() => toggleCol(c.key)} />
                {c.label}
              </label>
            ))}
          </div>
          {!done && <p className="text-slate-500 mt-4">Ajuste os filtros e clique em Gerar para montar o relatório.</p>}
        </div>
      </div>

      {done && (
        <div className="mt-8">
          <div className="card text-center py-4 px-3">
            <span className="font-bold text-slate-900" style={{ fontSize: 22 }}>RELATÓRIO {block.toUpperCase()}</span>
          </div>
          <div className="card p-4 mt-3">
            <strong className="text-slate-900">Filtros aplicados</strong>
            <p className="text-sm text-slate-600 mt-1">{filtrosAplicados}</p>
          </div>
          <div className="flex justify-end items-center gap-3 mt-3 text-sm flex-wrap text-slate-500">
            <span>Gerado em {nowStr}</span>
            <button onClick={() => window.print()} className="btn-ghost inline-flex items-center gap-1.5"><Printer size={15} />Imprimir</button>
            <button onClick={downloadXls} className="btn-ghost inline-flex items-center gap-1.5"><FileDown size={15} />Download XLS</button>
          </div>
          {rows.length === 0 ? (
            <p className="text-slate-500 text-center py-8">Nenhum registro encontrado para os filtros aplicados.</p>
          ) : (
            <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80 bg-white">
              <table className="w-full text-sm min-w-[560px]">
                <thead className="table-head"><tr>{shownCols.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className={`table-row border-b border-slate-100 last:border-0 ${i % 2 === 1 ? "bg-slate-50/60" : ""}`}>
                      {shownCols.map((c) => <td key={c.key} className="px-3 py-2.5">{fmt(r[c.key], c.key, c.label)}</td>)}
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
