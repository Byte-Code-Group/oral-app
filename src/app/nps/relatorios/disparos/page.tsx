
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { monthStartISO, monthEndISO } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Page() { await requireAuth("/nps/login"); return (<NpsShell title="Relatório de disparos">
<div className="card p-4"><div className="flex gap-2 flex-wrap"><input type="date" defaultValue={monthStartISO()} className="input-box !w-40" /><input type="date" defaultValue={monthEndISO()} className="input-box !w-40" /><select className="input-box !w-64"><option>Campanha de NPS - Automática</option></select><select className="input-box !w-40"><option>Detalhar por unidade: Não</option><option>Sim</option></select><button className="btn-primary">Gerar Relatório</button></div>
<table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>CANAL</th><th>DISPAROS</th><th>RESPOSTAS</th><th>PERCENTUAL</th><th>TX. RETORNO</th><th>RESP</th><th>INVÁLIDOS</th><th>%</th></tr></thead><tbody>
{[["EMAIL","113","0","0%","0%","0","21","15,7%"],["SMS","0","0","0%","0%","0","0","0%"],["APP","0","0","0%","0%","0","0","0%"],["CALL","20","7","35%","35%","7","0","0%"],["WHATS","291","63","21,6%","21,6%","63","0","0%"]].map((r) => (<tr key={r[0]} className="border-b">{r.map((c, i) => <td key={i} className="px-3 py-2">{c}</td>)}</tr>))}
</tbody></table>
<p className="text-slate-500 text-sm mt-3">Gráficos: Disparos x Respostas · Disparos (30 dias) · Respostas (30 dias)</p></div>
</NpsShell>); }
