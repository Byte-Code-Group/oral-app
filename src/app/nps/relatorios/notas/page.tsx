
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { monthStartISO, monthEndISO } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Page() { await requireAuth("/nps/login"); return (<NpsShell title="Relatório de Notas">
<div className="flex justify-end mb-2"><button className="btn-primary">exportar dados</button></div>
<details className="card p-4" open><summary className="font-semibold cursor-pointer">Selecionar filtros</summary>
<div className="grid md:grid-cols-3 gap-3 mt-3 text-sm">
<label>Campanha<select className="input-box"><option>Todas</option><option>Participantes incompletos - Sem justificativa</option><option>Campanha de NPS - Automática</option></select></label>
<label>Data início<input type="date" defaultValue={monthStartISO()} className="input-box" /></label>
<label>Data fim<input type="date" defaultValue={monthEndISO()} className="input-box" /></label>
<label>Nota mínima<input type="number" defaultValue="0" className="input-box" /></label>
<label>Nota máxima<input type="number" defaultValue="10" className="input-box" /></label>
<label>Exibir<select className="input-box"><option>Participantes que deram nota</option><option>Participantes que não deram nota</option></select></label>
<label>Tipo paciente<select className="input-box"><option>P_SEM_TRATAMENTO</option><option>P_CONCLUIDOS</option><option>P_ORCADOS</option><option>P_APROVADOS</option></select></label>
<label>Tipo tratamento<select className="input-box"><option>CLÍNICA_GERAL</option><option>IMPLANTODONTIA</option><option>ORTODONTIA</option><option>PRÓTESE</option><option>SEM_TRATAMENTO</option></select></label>
<label>Origem<select className="input-box"><option>Aplicativo</option><option>Callcenter</option><option>Email</option><option>SMS</option><option>Whatsapp</option></select></label>
</div><button className="btn-primary mt-4">Gerar Relatório</button></details>
<div className="grid md:grid-cols-4 gap-3 mt-4">{[["DETRATORES","4"],["NEUTROS","3"],["PROMOTORES","14"],["NPS","48"]].map(([l,v]) => (<div key={l} className="card p-4 text-center"><div className="text-sm">{l}</div><div className="text-2xl text-blue-600">{v}</div></div>))}</div>
<p className="text-slate-500 text-sm mt-4">Principais motivos - Wordcloud · Justificativas dos participantes - Wordcloud</p>
<table className="w-full text-sm mt-3 bg-white"><thead className="table-head"><tr><th>DATA</th><th>NOME</th><th>UNIDADE</th><th>MOTIVO</th><th>NOTA</th><th>DESC</th><th>NOTA PREST</th><th>DESC PREST</th></tr></thead><tbody><tr><td className="px-3 py-2" colSpan={8}>Gere o relatório com os filtros acima para listar as notas.</td></tr></tbody></table>
<p className="text-xs text-slate-500 mt-2">Resultados por página: 100/200/300/400/500/Todos (lento) · Pesquisar: · Anterior / Próximo · Exibindo de X até Y de Z registros</p>
</NpsShell>); }
