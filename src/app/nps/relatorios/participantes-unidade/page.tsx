
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
export const dynamic = "force-dynamic";
export default async function Page() { await requireAuth("/nps/login"); return (<NpsShell title="Participantes por unidade">
<div className="card p-4"><button className="btn-primary">Gerar Relatório</button>
<table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>UNIDADE</th><th>PARTICIPANTES</th></tr></thead><tbody>{[["BAMBUÍ","8"],["FORMIGA","63"],["PIUMHI","63"],["ARCOS","21"]].map((r) => (<tr key={r[0]} className="border-b"><td className="px-3 py-2">{r[0]}</td><td className="px-3 py-2">{r[1]}</td></tr>))}</tbody></table></div>
</NpsShell>); }
