
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { monthStartISO, monthEndISO } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Page() { await requireAuth("/nps/login"); return (<NpsShell title="Relatório de ligações">
<div className="card p-4"><div className="flex gap-2 flex-wrap"><input type="date" defaultValue={monthStartISO()} className="input-box !w-40" /><input type="date" defaultValue={monthEndISO()} className="input-box !w-40" /><button className="btn-primary">Gerar Relatório</button></div>
<table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>USUARIO</th><th>AVALIADAS</th><th>NÃO ATENDIDAS</th><th>NÃO RESPONDIDAS</th><th>LIGAÇÕES PAC. INC.</th><th>TOTAL</th></tr></thead><tbody><tr className="border-b"><td className="px-3 py-2">Gestao</td><td className="px-3 py-2">20</td><td className="px-3 py-2">0</td><td className="px-3 py-2">0</td><td className="px-3 py-2">0</td><td className="px-3 py-2">20</td></tr></tbody></table></div>
</NpsShell>); }
