import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonth, currentPeriodBR, currentYear } from "@/lib/utils";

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
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar o campeonato. Recarregue a página para tentar novamente.</p>}
      <div className="table-wrap">
        <table className="data-table min-w-[480px]">
          <thead><tr><th>Posição</th><th>Unidade</th><th>Indicadores lançados</th><th>Soma dos valores</th></tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="empty-cell">Nenhum valor de indicador lançado neste mês. O ranking aparece quando os valores forem registrados.</td></tr>
            ) : rows.map((r, i) => (
              <tr key={r.name}>
                <td>{i + 1}</td>
                <td>{r.name}</td>
                <td>{r.indicators}</td>
                <td>{r.total.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </BiShell>
  );
}
