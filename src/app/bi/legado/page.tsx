import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonth, currentPeriodBR, currentYear } from "@/lib/utils";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

export const dynamic = "force-dynamic";

/** Mapa estratégico: resumo dos indicadores cadastrados e dos valores
 *  lançados no mês atual. */
export default async function Legado() {
  const user = await requireAuth("/bi/pages/login");
  const month = currentMonth();
  const year = currentYear();
  let totalIndicators = 0;
  let launched = 0;
  let groups: { groupName: string; _count: number }[] = [];
  let loadError = false;
  try {
    totalIndicators = await prisma.biIndicator.count();
    launched = await prisma.biIndicatorValue.count({ where: { month, year, ...unitScope(user) } });
    groups = (await prisma.biIndicator.groupBy({ by: ["groupName"], _count: { _all: true } })).map((g) => ({ groupName: g.groupName, _count: g._count._all })).sort((a, b) => a.groupName.localeCompare(b.groupName));
  } catch (e) {
    console.error("bi mapa estratégico: falha ao carregar", e);
    loadError = true;
  }

  return (
    <BiShell title={`Mapa estratégico · ${currentPeriodBR()}`}>
      {loadError && <LoadError>Não foi possível carregar o mapa estratégico. Recarregue a página para tentar novamente.</LoadError>}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="card p-5 text-center">
          <div className="kpi-label">Indicadores cadastrados</div>
          <div className="kpi-value">{totalIndicators}</div>
        </div>
        <div className="card p-5 text-center">
          <div className="kpi-label">Valores lançados no mês</div>
          <div className="kpi-value">{launched}</div>
        </div>
        <div className="card p-5 text-center">
          <div className="kpi-label">Grupos de indicadores</div>
          <div className="kpi-value">{groups.length}</div>
        </div>
      </div>
      <h2 className="section-title mt-6 mb-2">Indicadores por grupo</h2>
      {groups.length === 0 ? (
        <div className="card empty-state">Nenhum indicador cadastrado.</div>
      ) : (
        <div className="table-wrap">
          <SortTable
            className="min-w-[400px]"
            cols={["Grupo", "Indicadores"]}
            rows={groups.map((g) => [g.groupName, g._count])}
          />
        </div>
      )}
    </BiShell>
  );
}
