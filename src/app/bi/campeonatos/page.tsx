import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonth, currentPeriodBR, currentYear } from "@/lib/utils";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

export const dynamic = "force-dynamic";

/** Campeonatos: ranking das unidades pelos valores de indicadores
 *  lançados no mês. Sem lançamentos, a tabela fica vazia — nenhum
 *  ponto é inventado. */
export default async function Campeonatos() {
  const user = await requireAuth("/bi/pages/login");
  const month = currentMonth();
  const year = currentYear();
  let rows: { name: string; indicators: number; total: number }[] = [];
  let loadError = false;
  try {
    const values = await prisma.biIndicatorValue.findMany({
      where: { month, year, ...unitScope(user) },
      include: { unit: true },
    });
    const byUnit = new Map<string, { indicators: number; total: number }>();
    for (const v of values) {
      const name = v.unit?.name ?? "Sem unidade";
      const cur = byUnit.get(name) ?? { indicators: 0, total: 0 };
      cur.indicators++;
      cur.total += Number(v.value);
      byUnit.set(name, cur);
    }
    rows = [...byUnit.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.total - a.total);
  } catch (e) {
    console.error("bi campeonatos: falha ao carregar", e);
    loadError = true;
  }

  return (
    <BiShell title={`Campeonatos · ${currentPeriodBR()}`}>
      {loadError && <LoadError>Não foi possível carregar o campeonato. Recarregue a página para tentar novamente.</LoadError>}
      <div className="table-wrap">
        <SortTable
          className="min-w-[480px]"
          cols={["Posição", "Unidade", "Indicadores lançados", "Soma dos valores"]}
          rows={rows.map((r, i) => [i + 1, r.name, r.indicators, { v: r.total, show: r.total.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) }])}
          empty="Nenhum valor de indicador lançado neste mês. O ranking aparece quando os valores forem registrados."
        />
      </div>
    </BiShell>
  );
}
