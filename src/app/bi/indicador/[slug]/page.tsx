
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export default async function BiIndicador({ params }: { params: Promise<{ slug: string }> }) {
  await requireAuth("/bi/pages/login");
  const { slug } = await params;
  let ind: { name: string; goal: unknown; p25: unknown; p50: unknown; p75: unknown } | null = null;
  try { ind = await prisma.biIndicator.findUnique({ where: { slug } }); } catch { /* sem banco */ }
  const name = ind?.name ?? slug.replace(/_/g, " ");
  return (<BiShell title={`INDICADOR: ${name}`}>
    <div className="grid md:grid-cols-2 gap-4">
      <div className="card p-4"><div className="flex gap-2 text-sm"><span className="font-semibold">Anual</span><span className="text-slate-500">Rank Anual</span><span className="inline-flex text-slate-400" aria-hidden="true"><Search size={15} /></span></div><p className="text-slate-500 text-sm mt-3">Gráfico de linha (Anual, acumulado) — jan/24 a dez/26. Meta: {ind ? String(ind.goal) : "—"}</p><div className="h-24 bg-gray-50 rounded mt-2 flex items-end gap-1 p-2">{[30, 45, 40, 60, 55, 70, 65, 80, 75, 90, 85, 95].map((h, i) => <div key={i} className="bg-blue-600 flex-1" style={{ height: `${h}%` }} />)}</div></div>
      <div className="card p-4"><div className="flex gap-2 text-sm"><span className="font-semibold">Mensal</span><span className="text-slate-500">Rank Mensal</span><select className="input-box !w-32"><option>12 meses</option><option>18 meses</option><option>24 meses</option></select><button className="btn-ghost text-xs">Visualizar Zoom</button></div><p className="text-slate-500 text-sm mt-3">Gráfico de colunas (Mensal) com rótulos mensais e de dados. 0 Unidades no Rank.</p></div>
    </div>
    <div className="bg-blue-600 text-white rounded p-3 mt-4 flex justify-between"><span>Indicadores Raizes</span><button>+</button></div>
    <p className="text-slate-500 text-sm mt-2">Nenhum registro encontrado</p>
    <p className="text-xs text-slate-500 mt-2">Rank Anual: tabela das 236 unidades da rede. Percentil 25: 515,16 | Percentil 50: 697,96 | Percentil 75: 810,84 (exemplo do inventário para % Ag. Ociosa).</p>
  </BiShell>);
}
