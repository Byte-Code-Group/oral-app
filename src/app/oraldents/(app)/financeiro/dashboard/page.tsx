
import { prisma } from "@/lib/prisma";
import { brl, fmtDate } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function FinanceiroDashboard() {
  let recebimentos = 0, despesas = 0;
  let aReceber: { id: string; clientName: string | null; totalValue: unknown; remainingValue: unknown; dueDate: Date | null }[] = [];
  let aPagar: { id: string; supplierName: string | null; totalValue: unknown; remainingValue: unknown; dueDate: Date | null }[] = [];
  try {
    const txs = await prisma.financialTransaction.findMany();
    recebimentos = txs.filter((t) => t.kind === "Receita").reduce((s, t) => s + Number(t.amount), 0);
    despesas = txs.filter((t) => t.kind === "Despesa").reduce((s, t) => s + Number(t.amount), 0);
    const inst = await prisma.installment.findMany({ take: 10 });
    aReceber = inst.filter((i) => i.kind === "Receber");
    aPagar = inst.filter((i) => i.kind === "Pagar");
  } catch { /* sem banco: mostra zeros e estados vazios */ }
  return (
    <div className="bg-white rounded-lg p-6">
      <div className="flex justify-between items-center"><h1 className="text-2xl text-primary">Dashboard Financeiro</h1><span className="text-sm text-muted">Seção: FINANCEIRO</span></div>
      <div className="bg-gray-100 rounded p-3 flex gap-2 mt-4 flex-wrap"><span className="text-sm">Período:</span><input type="date" defaultValue="2026-12-01" className="input-box !w-40" /><span>a</span><input type="date" defaultValue="2026-12-31" className="input-box !w-40" /><button className="btn-primary">Filtrar</button></div>
      <h2 className="text-lg mt-6 mb-3">Visão geral</h2>
      <div className="grid md:grid-cols-3 gap-4">
        <div className="card p-5"><div className="text-muted text-sm">Recebimentos</div><div className="text-2xl text-green-600">{brl(recebimentos)}</div></div>
        <div className="card p-5"><div className="text-muted text-sm">Despesas</div><div className="text-2xl text-red-600">{brl(despesas)}</div></div>
        <div className="card p-5"><div className="text-muted text-sm">Saldo em Caixa</div><div className="text-2xl text-primary">{brl(recebimentos - despesas)}</div></div>
      </div>
      <h2 className="text-lg mt-8 mb-3">Contas a Receber</h2>
      {aReceber.length === 0 ? <p className="text-muted">Nenhum item encontrado</p> : (<><table className="w-full text-sm"><thead className="table-head"><tr><th>Cliente</th><th>Valor Total</th><th>Valor Restante</th><th>Vencimento</th><th>Ações</th></tr></thead><tbody>{aReceber.map((r) => (<tr key={r.id} className="border-b"><td className="px-3 py-2">{r.clientName}</td><td className="px-3 py-2">{brl(Number(r.totalValue))}</td><td className="px-3 py-2">{brl(Number(r.remainingValue))}</td><td className="px-3 py-2">{fmtDate(r.dueDate)}</td><td className="px-3 py-2"><a href="/oraldents/financeiro" className="text-primary underline">Baixar</a></td></tr>))}</tbody></table><button className="btn-ghost mt-2 text-sm">Exibir tudo</button></>)}
      <h2 className="text-lg mt-8 mb-3">Contas a Pagar</h2>
      {aPagar.length === 0 ? <p className="text-muted">Nenhum item encontrado</p> : (<table className="w-full text-sm"><thead className="table-head"><tr><th>Fornecedor</th><th>Valor Total</th><th>Valor Restante</th><th>Vencimento</th><th>Ações</th></tr></thead><tbody>{aPagar.map((r) => (<tr key={r.id} className="border-b"><td className="px-3 py-2">{r.supplierName}</td><td className="px-3 py-2">{brl(Number(r.totalValue))}</td><td className="px-3 py-2">{brl(Number(r.remainingValue))}</td><td className="px-3 py-2">{fmtDate(r.dueDate)}</td><td className="px-3 py-2"><a href="/oraldents/financeiro" className="text-primary underline">Baixar</a></td></tr>))}</tbody></table>)}
    </div>
  );
}
