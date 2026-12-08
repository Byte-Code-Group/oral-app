
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { BI_GROUPS } from "@/lib/modules";
import Link from "next/link";
import { brl } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function BiDashboard({ searchParams }: { searchParams: Promise<{ grupo?: string; categoria?: string }> }) {
  await requireAuth("/bi/pages/login");
  const sp = await searchParams;
  const group = sp.grupo || "Inicial";
  let indicators: { id: string; name: string; slug: string; goal: unknown; p25: unknown; p50: unknown; p75: unknown; lowerIsBetter: boolean }[] = [];
  let all: { name: string; slug: string }[] = [];
  try {
    indicators = await prisma.biIndicator.findMany({ where: { groupName: group }, take: 8 });
    all = await prisma.biIndicator.findMany({ take: 340, select: { name: true, slug: true } });
  } catch { /* sem banco */ }
  return (<BiShell title="INDICADORES PRINCIPAIS">
    <div className="flex gap-2 flex-wrap items-center"><input placeholder="Acessar Indicador — pesquise no catálogo" className="input-box !w-80" list="bi-cat" /><datalist id="bi-cat">{all.map((a) => <option key={a.slug} value={a.name} />)}</datalist><span className="text-xs text-slate-500">Catálogo com cerca de 340 indicadores (seed com os de Agendamentos (%) e os grupos principais).</span></div>
    {sp.categoria && <p className="text-sm text-slate-500 mt-2">Categoria: {sp.categoria}</p>}
    <div className="flex gap-1 flex-wrap mt-4">{BI_GROUPS.map((g) => (<Link key={g} href={`/bi/dashboard?grupo=${encodeURIComponent(g)}`} className={g === group ? "bg-blue-600 text-white px-3 py-1.5 rounded text-sm" : "bg-white border px-3 py-1.5 rounded text-sm"}>{g}</Link>))}</div>
    <div className="flex gap-2 mt-3"><button className="btn-ghost text-sm">ADICIONAR GRUPO</button><button className="btn-ghost text-sm">EDITAR GRUPOS</button></div>
    {indicators.length === 0 ? <p className="text-slate-500 mt-6">Processando... Nenhum indicador carregado — rode o seed (npx prisma db seed) para popular os indicadores e metas.</p> : (
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">{indicators.map((ind) => (
        <div key={ind.id} className="bg-white rounded border-t-4 border-blue-500 p-4">
          <Link href={`/bi/indicador/${ind.slug}`} className="text-blue-600 font-semibold hover:underline">{ind.name}</Link>
          <div className="flex gap-2 text-xs mt-2"><span className="bg-gray-100 px-2 py-0.5 rounded">Mensal</span><span className="bg-gray-100 px-2 py-0.5 rounded">Rank Mensal</span><span className="bg-gray-100 px-2 py-0.5 rounded">Proporção</span></div>
          <div className="mt-3 text-center"><div className="text-2xl">{brl(Number(ind.goal) * 0.85)}</div><div className="text-xs text-slate-500">Meta: {brl(Number(ind.goal))}</div></div>
          <div className="mt-2"><span className="bg-black text-white text-xs px-2 py-0.5 rounded">Meta máxima: {brl(Number(ind.goal))}</span></div>
          <div className="flex gap-1 mt-2 text-[11px]"><span className="bg-green-100 px-1.5 rounded">Percentil 75: {String(ind.p75)}</span><span className="bg-orange-100 px-1.5 rounded">Percentil 50: {String(ind.p50)}</span><span className="bg-red-100 px-1.5 rounded">Percentil 25: {String(ind.p25)}</span></div>
          {ind.lowerIsBetter && <p className="text-[11px] text-slate-500 mt-1">Menor é melhor: 25 verde / 50 laranja / 75 vermelho.</p>}
        </div>))}</div>)}
    <button className="btn-ghost mt-4">Mais Indicadores</button>
  </BiShell>);
}
