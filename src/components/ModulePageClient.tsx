
"use client";
import { useState } from "react";
import CrudTable, { type Col } from "./CrudTable";
export type CrudCfg = { block: string; model: string; columns: Col[]; createLabel: string; fields: { key: string; label: string; type?: string }[]; note?: string };
export default function ModulePageClient({ title, blocks, configs, intro }: { title: string; blocks: string[]; configs: CrudCfg[]; intro?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const cfg = configs.find((c) => c.block === active);
  return (
    <div className="bg-white rounded-lg p-6 min-h-[70vh]">
      <div className="flex items-center justify-between mb-2"><h1 className="text-2xl text-primary">{title}</h1><a href="/oraldents/inicio" className="btn-ghost text-sm">Voltar para o Menu Inicial</a></div>
      {intro && <p className="text-muted text-sm mb-4">{intro}</p>}
      {active && cfg ? (
        <div><button className="btn-ghost mb-4" onClick={() => setActive(null)}>← Voltar</button><h2 className="text-lg text-primary mb-3">{active}</h2>{cfg.note && <p className="text-sm text-muted mb-3">{cfg.note}</p>}<CrudTable model={cfg.model} columns={cfg.columns} createLabel={cfg.createLabel} fields={cfg.fields} title={active} /></div>
      ) : active ? (
        <div><button className="btn-ghost mb-4" onClick={() => setActive(null)}>← Voltar</button><h2 className="text-lg text-primary mb-3">{active}</h2><p className="text-muted">Use os filtros abaixo para gerar e exportar este relatório a partir dos dados do banco.</p><ReportView block={active} /></div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{blocks.map((b) => (<button key={b} onClick={() => setActive(b)} className="card p-5 text-left hover:border-magenta"><span className="text-magenta text-xl mr-2">▦</span><span className="text-primary">{b}</span></button>))}</div>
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
    <div className="flex gap-2 flex-wrap"><button className="btn-primary" onClick={gerar}>Gerar Relatório</button><button className="btn-ghost" onClick={csv}>Exportar CSV</button></div>
    {!done ? <p className="text-muted mt-4">Clique em Gerar Relatório para ver os dados.</p> : rows.length === 0 ? <p className="text-muted mt-4">Nenhum item encontrado</p> : (
      <table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>Descrição</th><th>Valor</th><th>Status</th></tr></thead><tbody>{rows.map((r, i) => (<tr key={i} className="border-b"><td className="px-3 py-2">{String(r.description ?? "")}</td><td className="px-3 py-2">{String(r.amount ?? "")}</td><td className="px-3 py-2">{String(r.status ?? "")}</td></tr>))}</tbody></table>)}
  </div>);
}
