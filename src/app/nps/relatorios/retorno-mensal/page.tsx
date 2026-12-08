
import NpsShell from "@/components/NpsShell";
export const dynamic = "force-dynamic";
export default function Page() { return (<NpsShell title="Tx. de retorno mensal">
<div className="card p-4"><button className="btn-primary">Gerar Relatório</button><div className="mt-4 border rounded p-6 text-center text-slate-500">Gráfico de taxa de retorno mensal — selecione uma campanha para gerar.</div></div>
</NpsShell>); }
