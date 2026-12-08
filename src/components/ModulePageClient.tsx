"use client";
import { useState } from "react";
import CrudTable, { type Col } from "./CrudTable";
export type CrudCfg = { block: string; model: string; columns: Col[]; createLabel: string; fields: { key: string; label: string; type?: string }[]; note?: string };

function GridIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="#E91E63" aria-hidden="true" className="shrink-0">
      <rect x="0" y="0" width="8" height="8" rx="1" />
      <rect x="10" y="0" width="8" height="8" rx="1" />
      <rect x="20" y="0" width="8" height="8" rx="1" />
      <rect x="0" y="10" width="8" height="8" rx="1" />
      <rect x="10" y="10" width="8" height="8" rx="1" />
      <rect x="20" y="10" width="8" height="8" rx="1" />
      <rect x="0" y="20" width="8" height="8" rx="1" />
      <rect x="10" y="20" width="8" height="8" rx="1" />
      <rect x="20" y="20" width="8" height="8" rx="1" />
    </svg>
  );
}

export default function ModulePageClient({ title, blocks, configs, intro }: { title: string; blocks: string[]; configs: CrudCfg[]; intro?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const cfg = configs.find((c) => c.block === active);
  return (
    <div className="bg-white rounded-xl p-8 md:p-10 min-h-[80vh]">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-4xl font-light text-primary">{title}</h1>
        <a href="/oraldents/inicio" className="btn-ghost text-base px-5 py-2.5 whitespace-nowrap">Voltar para o Menu Inicial</a>
      </div>
      {intro && <p className="text-lg text-muted mt-3 mb-8">{intro}</p>}
      {active && cfg ? (
        <div><button className="btn-ghost mb-5" onClick={() => setActive(null)}>← Voltar</button><h2 className="text-2xl text-primary mb-4">{active}</h2>{cfg.note && <p className="text-base text-muted mb-4">{cfg.note}</p>}<CrudTable model={cfg.model} columns={cfg.columns} createLabel={cfg.createLabel} fields={cfg.fields} title={active} /></div>
      ) : active ? (
        <div><button className="btn-ghost mb-5" onClick={() => setActive(null)}>← Voltar</button><h2 className="text-2xl text-primary mb-4">{active}</h2><p className="text-muted">Use os filtros abaixo para gerar e exportar este relatório a partir dos dados do banco.</p><ReportView block={active} /></div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{blocks.map((b) => (<button key={b} onClick={() => setActive(b)} className="card p-6 text-left hover:border-magenta transition-colors flex items-center gap-3"><GridIcon /><span className="text-xl text-primary">{b}</span></button>))}</div>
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
