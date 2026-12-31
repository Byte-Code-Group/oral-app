"use client";
import { useEffect, useRef, useState } from "react";
import { brl, fmtCell, fmtDate, monthStartISO, monthEndISO } from "@/lib/utils";
import { parseDecimalValue } from "@/lib/masks";
import { Printer, FileDown, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import DateInput from "./DateInput";
import { useSort } from "./useSort";
import { printSheet } from "@/lib/print";
import { buildReport, type ReportColumn, type ReportResult, type Row } from "./relatorios-extra/reportBuilders";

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

const fmt = (v: unknown, key?: string, label?: string) => fmtCell(v, key, label);

/**
 * Relatório nomeado com recorte próprio (ver relatorios-extra): período e
 * busca filtram de verdade, totais das colunas marcadas, gráfico quando o
 * relatório é mensal e folha de impressão limpa — só o relatório vai
 * para o papel. Sem registro na fonte, a folha diz de onde viria.
 */
export default function ReportView({ block }: { block: string; model?: string }) {
  const [de, setDe] = useState(monthStartISO());
  const [ate, setAte] = useState(monthEndISO());
  const [busca, setBusca] = useState("");
  const [result, setResult] = useState<ReportResult | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState<{ de: string; ate: string; busca: string } | null>(null);
  const [unitName, setUnitName] = useState("");
  const { th, apply } = useSort();
  const sheetRef = useRef<HTMLDivElement>(null);
  const nowStr = new Date().toLocaleString("pt-BR");

  useEffect(() => {
    fetch("/api/auth/unit").then((r) => r.json()).then((j) => setUnitName(j.name || "")).catch(() => {});
  }, []);
  useEffect(() => { setResult(null); setApplied(null); setChecked([]); }, [block]);

  const columns: ReportColumn[] = result?.columns ?? [];
  const shownCols = columns.filter((c) => checked.includes(c.key));
  const q = (applied?.busca ?? "").toLowerCase();
  const rows = (result?.rows ?? []).filter((row) => {
    if (!q) return true;
    const hay = columns.map((c) => fmt(row[c.key], c.key, c.label)).join(" ").toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    return hay.includes(q) || (qDigits.length >= 3 && hay.replace(/\D/g, "").includes(qDigits));
  });
  const sorted = apply(rows, (r, k) => r[k]);

  async function gerar() {
    setLoading(true);
    try {
      const built = await buildReport(block, de, ate, fetchAll);
      if (!built) throw new Error("Relatório não encontrado.");
      setResult(built);
      setChecked(built.columns.map((c) => c.key));
      setApplied({ de, ate, busca: busca.trim() });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha de conexão ao gerar o relatório. Tente novamente.", "err");
    } finally {
      setLoading(false);
    }
  }

  function toggleCol(k: string) {
    setChecked((cs) => cs.includes(k) ? cs.filter((c) => c !== k) : [...cs, k]);
  }

  function downloadCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = shownCols.map((c) => esc(c.label)).join(";");
    const body = sorted.map((r) => shownCols.map((c) => esc(fmt(r[c.key], c.key, c.label))).join(";")).join("\r\n");
    const blob = new Blob([`﻿${header}\r\n${body}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${block.replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const filtrosAplicados = applied
    ? `Período: ${fmtDate(applied.de) || "início"} até ${fmtDate(applied.ate) || "hoje"}${applied.busca ? ` | Busca: "${applied.busca}"` : ""} | ${rows.length} ${rows.length === 1 ? "registro" : "registros"}`
    : "";
  const totals = new Map<string, number>();
  for (const c of shownCols) {
    if (c.total) totals.set(c.key, sorted.reduce((acc, r) => acc + (parseDecimalValue(r[c.key]) || 0), 0));
  }
  const chartMax = Math.max(1, ...(result?.chart ?? []).flatMap((m) => [m.receita, m.despesa]));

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
          {result && <p className="text-xs text-slate-500">{result.note}.</p>}
        </div>

        <div className="flex-1 min-w-0 w-full">
          <h3 className="card-title mb-2">Colunas do relatório</h3>
          {columns.length === 0 ? (
            <p className="empty-state">Clique em Gerar: as colunas são as do recorte deste relatório, calculadas dos dados reais.</p>
          ) : (
            <div className="border border-slate-200/80 rounded-card overflow-hidden max-h-[420px] overflow-y-auto bg-white">
              {columns.map((c, i) => (
                <label key={c.key} className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer ${i % 2 === 1 ? "bg-slate-50/60" : "bg-white"}`}>
                  <input type="checkbox" checked={checked.includes(c.key)} onChange={() => toggleCol(c.key)} />
                  {c.label}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {result && (
        <div className="mt-8">
          <div className="flex justify-end items-center gap-3 mb-3 text-sm flex-wrap text-slate-500 no-print">
            <button onClick={() => printSheet(sheetRef.current, `Relatório ${block}`)} className="btn-ghost"><Printer size={15} />Imprimir</button>
            <button onClick={downloadCsv} className="btn-ghost"><FileDown size={15} />Download CSV</button>
          </div>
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
            <p className="print-meta text-sm text-slate-600 mt-1">{filtrosAplicados} | {result.note}</p>

            {result.chart && (
              <div className="mt-6">
                <div className="flex items-end gap-2 h-40">
                  {result.chart.map((m) => (
                    <div key={m.label} className="flex-1 flex flex-col items-center gap-1 h-full justify-end min-w-0">
                      <div className="flex items-end gap-1 h-full w-full justify-center">
                        <div title={`${m.label} receita ${brl(m.receita)}`} className="w-3 sm:w-4 rounded-t bg-emerald-500" style={{ height: `${Math.max(m.receita > 0 ? 3 : 0, (m.receita / chartMax) * 100)}%` }} />
                        <div title={`${m.label} despesa ${brl(m.despesa)}`} className="w-3 sm:w-4 rounded-t bg-red-400" style={{ height: `${Math.max(m.despesa > 0 ? 3 : 0, (m.despesa / chartMax) * 100)}%` }} />
                      </div>
                      <span className="text-micro text-slate-500">{m.label.slice(0, 3)}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-500 mr-1" />Receita
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-red-400 ml-4 mr-1" />Despesa
                </p>
              </div>
            )}

            {rows.length === 0 ? (
              <p className="empty-state">
                Nenhum registro na fonte deste relatório para o período. {result.note} — quando houver lançamento
                dessa origem, ele aparece aqui automaticamente.
              </p>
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
                              ? (/valor|receita|despesa|lucro|preço|fatura|diferença|saldo/i.test(c.label)
                                  ? brl(totals.get(c.key)!)
                                  : totals.get(c.key)!.toLocaleString("pt-BR"))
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
