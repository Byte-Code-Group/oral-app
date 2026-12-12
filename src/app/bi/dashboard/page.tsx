import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { BI_GROUPS } from "@/lib/modules";
import Link from "next/link";
import { brl, currentMonth, currentYear } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Indicadores principais do BI: metas e percentis cadastrados e o valor
 *  lançado no mês atual, quando existir. Sem valor lançado, mostra "—"
 *  em vez de um número calculado da meta. */
export default async function BiDashboard({ searchParams }: { searchParams: Promise<{ grupo?: string; categoria?: string; q?: string }> }) {
  await requireAuth("/bi/pages/login");
  const sp = await searchParams;
  const group = sp.grupo || "Inicial";
  const month = currentMonth();
  const year = currentYear();
  let indicators: { id: string; name: string; slug: string; unitMeasure: string; goal: unknown; maxGoal: unknown; p25: unknown; p50: unknown; p75: unknown; lowerIsBetter: boolean; values: { value: unknown }[] }[] = [];
  let loadError = false;
  try {
    indicators = await prisma.biIndicator.findMany({
      where: {
        ...(sp.q ? { name: { contains: sp.q, mode: "insensitive" } } : { groupName: group }),
      },
      include: { values: { where: { month, year }, take: 1 } },
      take: 24,
      orderBy: { name: "asc" },
    });
  } catch (e) {
    console.error("bi dashboard: falha ao carregar", e);
    loadError = true;
  }

  const fmtValue = (v: unknown, unit: string) => {
    if (v === null || v === undefined) return "—";
    const n = Number(v);
    if (unit === "R$") return brl(n);
    if (unit === "%") return `${n.toFixed(2).replace(".", ",")}%`;
    return n.toLocaleString("pt-BR");
  };

  return (
    <BiShell title="Indicadores principais">
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar os indicadores. Recarregue a página para tentar novamente.</p>}
      <form method="get" className="flex gap-2 flex-wrap items-center">
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Buscar indicador pelo nome..." className="input-box !w-80 max-w-full" aria-label="Buscar indicador" />
        <button type="submit" className="btn-primary text-sm">Buscar</button>
        {sp.q && <Link href="/bi/dashboard" className="btn-ghost text-sm">Limpar</Link>}
      </form>
      {sp.categoria && <p className="text-sm text-slate-500 mt-2">Categoria: {sp.categoria}</p>}
      <div className="flex gap-1.5 flex-wrap mt-4">
        {BI_GROUPS.map((g) => (
          <Link key={g} href={`/bi/dashboard?grupo=${encodeURIComponent(g)}`} className={g === group && !sp.q ? "bg-blue-600 text-white px-3 py-1.5 rounded-full text-sm font-semibold" : "bg-white border border-slate-200 px-3 py-1.5 rounded-full text-sm text-slate-600 hover:border-blue-300 hover:text-blue-600"}>{g}</Link>
        ))}
      </div>
      {indicators.length === 0 ? (
        <p className="text-slate-500 mt-6">{sp.q ? `Nenhum indicador encontrado para "${sp.q}".` : "Nenhum indicador cadastrado neste grupo."}</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          {indicators.map((ind) => {
            const current = ind.values[0]?.value;
            return (
              <div key={ind.id} className="card border-t-4 border-t-blue-500 p-4">
                <Link href={`/bi/indicador/${ind.slug}`} className="text-blue-600 font-semibold hover:underline">{ind.name}</Link>
                <div className="mt-3 text-center">
                  <div className="text-2xl font-bold text-slate-900">{fmtValue(current, ind.unitMeasure)}</div>
                  <div className="text-xs text-slate-500">{current === undefined ? "sem valor lançado no mês" : "valor do mês"} · Meta: {fmtValue(ind.goal, ind.unitMeasure)}</div>
                </div>
                {ind.maxGoal !== null && ind.maxGoal !== undefined && (
                  <div className="mt-2 text-center"><span className="bg-slate-900 text-white text-xs px-2 py-0.5 rounded-full">Meta máxima: {fmtValue(ind.maxGoal, ind.unitMeasure)}</span></div>
                )}
                <div className="flex gap-1 flex-wrap mt-3 text-[11px]">
                  <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">Percentil 75: {fmtValue(ind.p75, ind.unitMeasure)}</span>
                  <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">Percentil 50: {fmtValue(ind.p50, ind.unitMeasure)}</span>
                  <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Percentil 25: {fmtValue(ind.p25, ind.unitMeasure)}</span>
                </div>
                {ind.lowerIsBetter && <p className="text-[11px] text-slate-500 mt-1">Neste indicador, menor é melhor.</p>}
              </div>
            );
          })}
        </div>
      )}
    </BiShell>
  );
}
