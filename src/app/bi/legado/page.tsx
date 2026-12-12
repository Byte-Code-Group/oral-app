import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { currentMonth, currentPeriodBR, currentYear } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Mapa estratégico: resumo dos indicadores cadastrados e dos valores
 *  lançados no mês atual. */
export default async function Legado() {
  await requireAuth("/bi/pages/login");
  const month = currentMonth();
  const year = currentYear();
  let totalIndicators = 0;
  let launched = 0;
  let groups: { groupName: string; _count: number }[] = [];
  let loadError = false;
  try {
    totalIndicators = await prisma.biIndicator.count();
    launched = await prisma.biIndicatorValue.count({ where: { month, year } });
    groups = (await prisma.biIndicator.groupBy({ by: ["groupName"], _count: { _all: true } })).map((g) => ({ groupName: g.groupName, _count: g._count._all })).sort((a, b) => a.groupName.localeCompare(b.groupName));
  } catch (e) {
    console.error("bi mapa estratégico: falha ao carregar", e);
    loadError = true;
  }

  return (
    <BiShell title={`Mapa estratégico · ${currentPeriodBR()}`}>
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar o mapa estratégico. Recarregue a página para tentar novamente.</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className="card p-4 text-center">
          <div className="text-sm text-slate-500">Indicadores cadastrados</div>
          <div className="text-3xl font-bold text-blue-600">{totalIndicators}</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-sm text-slate-500">Valores lançados no mês</div>
          <div className="text-3xl font-bold text-blue-600">{launched}</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-sm text-slate-500">Grupos de indicadores</div>
          <div className="text-3xl font-bold text-blue-600">{groups.length}</div>
        </div>
      </div>
      <h2 className="text-lg font-semibold text-slate-900 mt-6 mb-2">Indicadores por grupo</h2>
      {groups.length === 0 ? (
        <p className="text-slate-500">Nenhum indicador cadastrado.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
          <table className="w-full text-sm min-w-[400px]">
            <thead className="table-head"><tr><th>Grupo</th><th>Indicadores</th></tr></thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.groupName} className="table-row border-b border-slate-100 last:border-0">
                  <td className="px-3 py-2.5">{g.groupName}</td>
                  <td className="px-3 py-2.5">{g._count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </BiShell>
  );
}
