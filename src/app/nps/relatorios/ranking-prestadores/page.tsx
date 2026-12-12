
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { monthStartISO, monthEndISO } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Page() { await requireAuth("/nps/login"); return (<NpsShell title="Ranking dos prestadores">
<div className="card p-4"><div className="flex gap-2 flex-wrap"><input type="date" defaultValue={monthStartISO(3)} className="input-box !w-40" /><input type="date" defaultValue={monthEndISO()} className="input-box !w-40" /><button className="btn-primary">Gerar Relatório</button></div>
<p className="text-slate-500 text-sm mt-3">Principais motivos - Wordcloud · Justificativas dos participantes - Wordcloud</p>
{["Ranking Geral - TODOS","Ranking - CLINICA_GERAL","Ranking - ORTODONTIA","Ranking - IMPLANTODONTIA","Ranking - PROTESE","Ranking - SEM_TRATAMENTO","Ranking - CARTAO_FIDELIDADE"].map((s) => (<details key={s} className="border rounded p-3 mt-2"><summary className="cursor-pointer font-semibold">+ {s}</summary><table className="w-full text-sm mt-2"><thead className="table-head"><tr><th>#</th><th>DENTISTA</th><th>UNIDADE</th><th>ESPECIALIDADE</th><th>DETRATORES</th><th>NEUTROS</th><th>PROMOTORES</th><th>TOTAL</th><th>NPS</th></tr></thead><tbody><tr><td className="px-3 py-2" colSpan={9}>Nenhum item encontrado para este recorte no seed.</td></tr></tbody></table></details>))}
</div>
</NpsShell>); }
