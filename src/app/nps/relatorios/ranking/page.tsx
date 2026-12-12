
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { monthStartISO, monthEndISO } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Page() { await requireAuth("/nps/login"); return (<NpsShell title="Ranking das unidades">
<div className="card p-4"><div className="flex gap-2 flex-wrap"><input type="date" defaultValue={monthStartISO()} className="input-box !w-40" /><input type="date" defaultValue={monthEndISO()} className="input-box !w-40" /><label className="text-sm">Mín. Respostas <input type="number" defaultValue="0" className="input-box !w-20" /></label><label className="text-sm">Max. Respostas <input type="number" defaultValue="9999" className="input-box !w-20" /></label><button className="btn-primary">Gerar</button></div>
<table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>#</th><th>UNIDADE</th><th>DETRATORES</th><th>NEUTROS</th><th>PROMOTORES</th><th>TOTAL RESPOSTAS</th><th>NPS</th></tr></thead><tbody><tr className="border-b"><td className="px-3 py-2">221</td><td className="px-3 py-2">Arcos</td><td className="px-3 py-2">4</td><td className="px-3 py-2">3</td><td className="px-3 py-2">14</td><td className="px-3 py-2">21</td><td className="px-3 py-2">48</td></tr></tbody></table><p className="text-xs text-slate-500 mt-2">228 linhas no ranking completo da rede (seed com Arcos).</p></div>
</NpsShell>); }
