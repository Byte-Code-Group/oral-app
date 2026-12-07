
"use client";
import { useState } from "react";
const TABS: Record<string, string[]> = {
  "Captação": ["Controle Leads", "Beeviral"],
  "Agendamentos": ["Taxa de Faltas", "Agendamentos", "Agendamentos Bot", "Horas Marcadas", "Agendamentos Bot", "Atendimento", "Clientes Retornando", "Clientes Novos", "Origem do Cliente", "Motivos de Falta"],
  "Orç/Tratamentos": ["Orçamentos", "Tratamentos", "Relatório de Vendas", "Venda de Produtos", "Procedimentos Realizados", "Procedimentos Agendados", "Assinaturas Orto", "Cancelamentos de Orto", "Acompanhamento Orto", "Assinaturas Prótese", "Assinaturas Implante", "Orçamentos por Profissional", "Orçamentos por Conveniados", "Radiografias", "Radiografias", "Procedimentos Realizados por Profissional", "Conversão de Orçamentos", "Desistências", "Orçamentos Abertos"],
  "Financeiro": ["Fechamento Mensal", "Relatório Financeiro", "Fluxo de Caixa", "Contas a Receber", "Contas a Pagar", "Recebimentos por Procedimento", "Recebimentos por Profissional", "Lançamentos por Conta", "Contas a Receber por Cliente", "Contas a Pagar por Fornecedor", "Recebimentos por Forma de Pagamento", "Recebimentos por Dia", "Saldo por Cliente", "Contas a Receber por Mês", "Recebimentos por Cliente", "Relatório DRE"],
  "Telefonia/SMS": ["Campanha SMS"],
  "SMS": ["Campanha SMS"],
  "Autorizações": ["Em Aberto", "Autorizadas"],
  "Estoque": ["Cadastro Produto"],
};
export default function RelatoriosPage() {
  const [tab, setTab] = useState("Captação");
  const [block, setBlock] = useState<string | null>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [done, setDone] = useState(false);
  async function gerar() {
    const r = await fetch(`/api/crud/financialTransactions?page=1`); const j = await r.json().catch(() => ({ rows: [] }));
    setRows(j.rows || []); setDone(true);
  }
  return (
    <div className="bg-white rounded-lg p-6 min-h-[70vh]">
      <div className="flex justify-between items-center"><h1 className="text-2xl text-primary">Relatórios</h1><a href="/oraldents/inicio" className="btn-ghost text-sm">Voltar para o Menu Inicial</a></div>
      <div className="flex gap-4 mt-4 border-b flex-wrap">{Object.keys(TABS).map((k) => (<button key={k} onClick={() => { setTab(k); setBlock(null); setDone(false); }} className={tab === k ? "pb-2 border-b-2 border-magenta text-primary font-semibold" : "pb-2 text-muted"}>{k}</button>))}</div>
      {block ? (<div className="mt-4"><button className="btn-ghost mb-4" onClick={() => setBlock(null)}>← Voltar</button><h2 className="text-lg text-primary mb-3">{block}</h2>
        <div className="flex gap-2 flex-wrap"><input type="date" defaultValue="2026-12-01" className="input-box !w-40" /><input type="date" defaultValue="2026-12-31" className="input-box !w-40" /><button className="btn-primary" onClick={gerar}>Gerar Relatório</button><button className="btn-ghost" onClick={() => { const csv = "descricao;valor;status\n" + rows.map((r) => `${r.description};${r.amount};${r.status}`).join("\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `${block}.csv`; a.click(); }}>Exportar CSV</button></div>
        {!done ? <p className="text-muted mt-4">Selecione o período e clique em Gerar Relatório.</p> : rows.length === 0 ? <p className="text-muted mt-4">Nenhum item encontrado</p> : (<table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>Descrição</th><th>Valor</th><th>Status</th></tr></thead><tbody>{rows.map((r, i) => (<tr key={i} className="border-b"><td className="px-3 py-2">{String(r.description ?? "")}</td><td className="px-3 py-2">{String(r.amount ?? "")}</td><td className="px-3 py-2">{String(r.status ?? "")}</td></tr>))}</tbody></table>)}
      </div>)
      : (<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">{TABS[tab].map((b, i) => (<button key={`${b}-${i}`} onClick={() => setBlock(b)} className="card p-5 text-left hover:border-magenta"><span className="text-primary">{b}</span></button>))}</div>)}
    </div>
  );
}
