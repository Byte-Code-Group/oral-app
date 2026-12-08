
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
export const dynamic = "force-dynamic";
export default async function Page() { await requireAuth("/nps/login"); return (<NpsShell title="Callcenter - Responder selecione a campanha">
<p className="text-sm text-slate-500">Callcenter &gt; Responder</p>
<table className="w-full text-sm mt-3 bg-white"><thead className="table-head"><tr><th>CAMPANHA</th><th>INÍCIO</th><th>FIM</th><th>PART.</th></tr></thead><tbody>
<tr className="border-b"><td className="px-3 py-2">Participantes incompletos - Sem justificativa</td><td className="px-3 py-2">01/12/2018</td><td className="px-3 py-2">31/12/2099</td><td className="px-3 py-2">0</td></tr>
<tr className="border-b"><td className="px-3 py-2">Campanha de NPS - Automática</td><td className="px-3 py-2">01/01/2018</td><td className="px-3 py-2">01/01/2099</td><td className="px-3 py-2">1.433</td></tr></tbody></table>
<div className="card p-4 mt-4"><p className="font-semibold">Localizar um participante específico:</p><div className="flex gap-2 mt-2"><input placeholder="Digite o nome ou ID do participante..." className="input-box" /><button className="btn-primary">Pesquisar</button></div>
<table className="w-full text-sm mt-3"><thead className="table-head"><tr><th>PARTICIPANTE</th><th>UNIDADE</th><th>TELEFONE</th><th>OBSERVAÇÃO</th></tr></thead><tbody><tr><td className="px-3 py-2" colSpan={4}>Nenhum item encontrado — busque um participante para listar.</td></tr></tbody></table>
<div className="flex gap-2 mt-3 flex-wrap"><button className="btn-ghost">EXIBIÇÃO PADRÃO</button><button className="btn-ghost">PARTICIPANTES ARQUIVADOS</button><button className="btn-ghost">PARTICIPANTES NÃO RESPONDERAM</button><button className="btn-ghost">EDITAR NOTA</button><button className="btn-ghost">exportar participantes</button></div></div>
</NpsShell>); }
