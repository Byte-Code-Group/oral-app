import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { getCurrentUnit } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BI_GROUPS } from "@/lib/modules";
import Link from "next/link";
import { brl, currentMonth, currentYear } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Indicadores principais do BI: metas e percentis cadastrados e o valor
 *  lançado no mês atual, quando existir. Sem valor lançado, mostra "—"
 *  em vez de um número calculado da meta. */
export default async function BiDashboard({ searchParams }: { searchParams: Promise<{ grupo?: string; categoria?: string; q?: string; mes?: string; ano?: string }> }) {
  await requireAuth("/bi/pages/login");
  const sp = await searchParams;
  const group = sp.grupo || "Inicial";
  // Período: ?mes&ano (vem do login do BI), padrão mês atual. Valor = da unidade selecionada.
  const month = Number(sp.mes) >= 1 && Number(sp.mes) <= 12 ? Number(sp.mes) : currentMonth();
  const year = Number(sp.ano) > 2000 ? Number(sp.ano) : currentYear();
  const period = `mes=${month}&ano=${year}`;
  const unit = await getCurrentUnit();
  let indicators: { id: string; name: string; slug: string; unitMeasure: string; goal: unknown; maxGoal: unknown; p25: unknown; p50: unknown; p75: unknown; lowerIsBetter: boolean; values: { value: unknown }[] }[] = [];
  let loadError = false;
  try {
    indicators = await prisma.biIndicator.findMany({
      where: {
        ...(sp.q ? { name: { contains: sp.q, mode: "insensitive" } } : { groupName: group }),
      },
      include: { values: { where: { month, year, unitId: unit?.id }, take: 1 } },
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
    <BiShell title="Indicadores principais" activeCategory={sp.categoria} scopeLabel={`${unit?.name ?? "Unidade"} · ${String(month).padStart(2, "0")}/${year}`}>
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar os indicadores. Recarregue a página para tentar novamente.</p>}
      <form method="get" className="flex gap-2 flex-wrap items-center">
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Buscar indicador pelo nome..." className="input-box !w-80 max-w-full" aria-label="Buscar indicador" />
        <input type="hidden" name="mes" value={month} />
        <input type="hidden" name="ano" value={year} />
        <button type="submit" className="btn-primary">Buscar</button>
        {sp.q && <Link href={`/bi/dashboard?${period}`} className="btn-ghost">Limpar</Link>}
      </form>
      {sp.categoria && <p className="text-sm text-slate-500 mt-2">Categoria: {sp.categoria}</p>}
      <div className="tab-group flex-wrap mt-4" role="tablist" aria-label="Grupos de indicadores">
        {BI_GROUPS.map((g) => (
          <Link key={g} href={`/bi/dashboard?grupo=${encodeURIComponent(g)}&${period}`} role="tab" aria-selected={g === group && !sp.q} className={`tab-pill ${g === group && !sp.q ? "active" : ""}`}>{g}</Link>
        ))}
      </div>
      {indicators.length === 0 ? (
        <div className="card empty-state mt-4">{sp.q ? `Nenhum indicador encontrado para "${sp.q}".` : "Nenhum indicador cadastrado neste grupo."}</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          {indicators.map((ind) => {
            const current = ind.values[0]?.value;
            return (
              <div key={ind.id} className="card card-hover border-t-4 border-t-blue-600 p-5">
                <Link href={`/bi/indicador/${ind.slug}`} className="text-blue-600 font-semibold hover:underline">{ind.name}</Link>
                <div className="mt-3 text-center">
                  <div className="kpi-value">{fmtValue(current, ind.unitMeasure)}</div>
                  <div className="text-xs text-slate-500">{current === undefined ? "sem valor lançado no mês" : "valor do mês"} · Meta: {fmtValue(ind.goal, ind.unitMeasure)}</div>
                </div>
                {ind.maxGoal !== null && ind.maxGoal !== undefined && (
                  <div className="mt-2 text-center"><span className="pill bg-slate-900 text-white">Meta máxima: {fmtValue(ind.maxGoal, ind.unitMeasure)}</span></div>
                )}
                <div className="flex gap-1.5 flex-wrap mt-3">
                  <span className="pill pill-success">Percentil 75: {fmtValue(ind.p75, ind.unitMeasure)}</span>
                  <span className="pill pill-warning">Percentil 50: {fmtValue(ind.p50, ind.unitMeasure)}</span>
                  <span className="pill pill-danger">Percentil 25: {fmtValue(ind.p25, ind.unitMeasure)}</span>
                </div>
                {ind.lowerIsBetter && <p className="text-micro text-slate-500 mt-1">Neste indicador, menor é melhor.</p>}
              </div>
            );
          })}
        </div>
      )}
    </BiShell>
  );
}
