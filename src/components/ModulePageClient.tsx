"use client";
import { useState } from "react";
import { ArrowLeft, FileDown, FileBarChart } from "lucide-react";
import CrudTable, { type Col } from "./CrudTable";
import SectionHeader from "./SectionHeader";
import VoltarButton from "./VoltarButton";
import BlockHub from "./BlockHub";
export type CrudCfg = { block: string; model: string; columns: Col[]; createLabel: string; fields: { key: string; label: string; type?: string }[]; note?: string };

export default function ModulePageClient({ title, blocks, configs, intro, icon }: { title: string; blocks: string[]; configs: CrudCfg[]; intro?: string; icon?: React.ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  const cfg = configs.find((c) => c.block === active);
  return (
    <div>
      <SectionHeader title={title} icon={icon} />
      {active && cfg ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <button className="btn-ghost mb-5 inline-flex items-center gap-2" onClick={() => setActive(null)}><ArrowLeft size={16} />Voltar</button>
          <h2 className="text-lg text-slate-900 font-bold mb-3">{active}</h2>
          {cfg.note && <p className="text-sm text-slate-500 mb-3">{cfg.note}</p>}
          <CrudTable model={cfg.model} columns={cfg.columns} createLabel={cfg.createLabel} fields={cfg.fields} title={active} />
          <VoltarButton />
        </div>
      ) : active ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <button className="btn-ghost mb-5 inline-flex items-center gap-2" onClick={() => setActive(null)}><ArrowLeft size={16} />Voltar</button>
          <h2 className="text-lg text-slate-900 font-bold mb-3">{active}</h2>
          <p className="text-slate-500">Use os filtros abaixo para gerar e exportar este relatório a partir dos dados do banco.</p>
          <ReportView block={active} />
          <VoltarButton />
        </div>
      ) : (
        <div>
          {intro && <p className="text-sm text-slate-500 mb-5">{intro}</p>}
          <BlockHub blocks={blocks} onSelect={setActive} />
          <VoltarButton />
        </div>
      )}
    </div>
  );
}
function ReportView({ block }: { block: string }) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [done, setDone] = useState(false);
  async function gerar() {
    const r = await fetch(`/api/crud/financialTransactions?q=&page=1`); const j = await r.json().catch(() => ({ rows: [] }));
    setRows(j.rows || []); setDone(true);
  }
  function csv() {
    const header = "descricao;valor;status\n";
    const body = rows.map((r) => `${r.description};${r.amount};${r.status}`).join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${block}.csv`; a.click();
  }
  return (<div className="mt-4">
    <div className="flex gap-2 flex-wrap"><button className="btn-primary inline-flex items-center gap-2" onClick={gerar}><FileBarChart size={16} />Gerar Relatório</button><button className="btn-ghost inline-flex items-center gap-2" onClick={csv}><FileDown size={16} />Exportar CSV</button></div>
    {!done ? <p className="text-slate-500 mt-4">Clique em Gerar Relatório para ver os dados.</p> : rows.length === 0 ? <p className="text-slate-500 mt-4">Nenhum item encontrado</p> : (
      <table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>Descrição</th><th>Valor</th><th>Status</th></tr></thead><tbody>{rows.map((r, i) => (<tr key={i} className="border-b"><td className="px-3 py-2">{String(r.description ?? "")}</td><td className="px-3 py-2">{String(r.amount ?? "")}</td><td className="px-3 py-2">{String(r.status ?? "")}</td></tr>))}</tbody></table>)}
  </div>);
}
