import Link from "next/link";
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { brl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** Detalhe do indicador: meta, percentis e histórico de valores lançados. */
export default async function BiIndicador({ params }: { params: Promise<{ slug: string }> }) {
  await requireAuth("/bi/pages/login");
  const { slug } = await params;
  let ind: {
    name: string; groupName: string; unitMeasure: string; goal: unknown; maxGoal: unknown;
    p25: unknown; p50: unknown; p75: unknown; lowerIsBetter: boolean;
    values: { month: number; year: number; value: unknown; unit: { name: string } | null }[];
  } | null = null;
  let loadError = false;
  try {
    ind = await prisma.biIndicator.findUnique({
      where: { slug },
      include: { values: { include: { unit: true }, orderBy: [{ year: "desc" }, { month: "desc" }], take: 36 } },
    });
  } catch (e) {
    console.error("bi indicador: falha ao carregar", e);
    loadError = true;
  }

  if (!ind) {
    return (
      <BiShell title="Indicador">
        {loadError ? (
          <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">Não foi possível carregar o indicador. Recarregue a página para tentar novamente.</p>
        ) : (
          <p className="text-slate-500">Indicador não encontrado. <Link href="/bi/dashboard" className="text-blue-600 hover:underline">Voltar aos indicadores</Link></p>
        )}
      </BiShell>
    );
  }

  const fmt = (v: unknown) => {
    if (v === null || v === undefined) return "—";
    const n = Number(v);
    if (ind.unitMeasure === "R$") return brl(n);
    if (ind.unitMeasure === "%") return `${n.toFixed(2).replace(".", ",")}%`;
    return n.toLocaleString("pt-BR");
  };
  const maxValue = Math.max(1, ...ind.values.map((v) => Number(v.value)));

  return (
    <BiShell title={`Indicador: ${ind.name}`}>
      <p className="text-sm text-slate-500">Grupo: {ind.groupName}{ind.lowerIsBetter ? " · neste indicador, menor é melhor" : ""}</p>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4">
        {([["Meta", ind.goal], ["Meta máxima", ind.maxGoal], ["Percentil 75", ind.p75], ["Percentil 50", ind.p50], ["Percentil 25", ind.p25]] as [string, unknown][]).map(([l, v]) => (
          <div key={l} className="card p-4 text-center">
            <div className="text-sm text-slate-500">{l}</div>
            <div className="text-xl font-bold text-blue-600">{fmt(v)}</div>
          </div>
        ))}
      </div>
      <h2 className="text-lg font-semibold text-slate-900 mt-6 mb-2">Valores lançados</h2>
      {ind.values.length === 0 ? (
        <p className="text-slate-500">Nenhum valor lançado para este indicador ainda.</p>
      ) : (
        <>
          <div className="card p-4">
            <div className="flex items-end gap-1.5 h-32" role="img" aria-label="Gráfico dos valores lançados por mês">
              {[...ind.values].reverse().map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <div className="w-full bg-blue-600 rounded-t" style={{ height: `${Math.max(4, (Number(v.value) / maxValue) * 100)}%` }} title={`${MONTHS[v.month - 1]}/${v.year}: ${fmt(v.value)}`} />
                  <span className="text-[10px] text-slate-500">{MONTHS[v.month - 1]}/{String(v.year).slice(2)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80 bg-white">
            <table className="w-full text-sm min-w-[440px]">
              <thead className="table-head"><tr><th>Mês</th><th>Unidade</th><th>Valor</th></tr></thead>
              <tbody>
                {ind.values.map((v, i) => (
                  <tr key={i} className="table-row border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2.5">{MONTHS[v.month - 1]}/{v.year}</td>
                    <td className="px-3 py-2.5">{v.unit?.name ?? "—"}</td>
                    <td className="px-3 py-2.5 font-semibold">{fmt(v.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Link href="/bi/dashboard" className="text-blue-600 text-sm hover:underline inline-block mt-4">Voltar aos indicadores</Link>
    </BiShell>
  );
}
