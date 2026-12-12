import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Ranking por tipo de tratamento, a partir das avaliações registradas.
 *  As avaliações não guardam o prestador, então o recorte é o tratamento. */
export default async function Page() {
  await requireAuth("/nps/login");
  let responses: { score: number; treatment: string | null }[] = [];
  let loadError = false;
  try {
    responses = await prisma.npsResponse.findMany({ select: { score: true, treatment: true } });
  } catch (e) {
    console.error("nps ranking prestadores: falha ao carregar", e);
    loadError = true;
  }
  const byTreatment = new Map<string, { detractors: number; neutrals: number; promoters: number }>();
  for (const r of responses) {
    const name = r.treatment ?? "Sem tratamento informado";
    const cur = byTreatment.get(name) ?? { detractors: 0, neutrals: 0, promoters: 0 };
    if (r.score <= 6) cur.detractors++;
    else if (r.score <= 8) cur.neutrals++;
    else cur.promoters++;
    byTreatment.set(name, cur);
  }
  const rows = [...byTreatment.entries()]
    .map(([name, v]) => {
      const total = v.detractors + v.neutrals + v.promoters;
      return { name, ...v, total, nps: total > 0 ? Math.round(((v.promoters - v.detractors) / total) * 100) : null };
    })
    .sort((a, b) => (b.nps ?? -999) - (a.nps ?? -999));

  return (
    <NpsShell title="Ranking dos prestadores">
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar o ranking. Recarregue a página para tentar novamente.</p>}
      <p className="text-sm text-slate-500 mb-3">Recorte por tipo de tratamento das avaliações registradas.</p>
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="table-head"><tr><th>#</th><th>Tratamento</th><th>Detratores</th><th>Neutros</th><th>Promotores</th><th>Total</th><th>NPS</th></tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Nenhuma avaliação registrada.</td></tr>
            ) : rows.map((r, i) => (
              <tr key={r.name} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{i + 1}</td>
                <td className="px-3 py-2.5">{r.name}</td>
                <td className="px-3 py-2.5">{r.detractors}</td>
                <td className="px-3 py-2.5">{r.neutrals}</td>
                <td className="px-3 py-2.5">{r.promoters}</td>
                <td className="px-3 py-2.5">{r.total}</td>
                <td className="px-3 py-2.5 font-semibold">{r.nps ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NpsShell>
  );
}
