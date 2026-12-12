import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { currentMonth, currentPeriodBR, currentYear } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Campeonatos: ranking das unidades pelos valores de indicadores
 *  lançados no mês. Sem lançamentos, a tabela fica vazia — nenhum
 *  ponto é inventado. */
export default async function Campeonatos() {
  await requireAuth("/bi/pages/login");
  const month = currentMonth();
  const year = currentYear();
  let rows: { name: string; indicators: number; total: number }[] = [];
  let loadError = false;
  try {
    const values = await prisma.biIndicatorValue.findMany({
      where: { month, year },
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
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar o campeonato. Recarregue a página para tentar novamente.</p>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[480px]">
          <thead className="table-head"><tr><th>Posição</th><th>Unidade</th><th>Indicadores lançados</th><th>Soma dos valores</th></tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="px-3 py-6 text-center text-slate-500">Nenhum valor de indicador lançado neste mês. O ranking aparece quando os valores forem registrados.</td></tr>
            ) : rows.map((r, i) => (
              <tr key={r.name} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{i + 1}</td>
                <td className="px-3 py-2.5">{r.name}</td>
                <td className="px-3 py-2.5">{r.indicators}</td>
                <td className="px-3 py-2.5">{r.total.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </BiShell>
  );
}
