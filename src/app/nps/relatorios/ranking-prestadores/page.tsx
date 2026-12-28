import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

export const dynamic = "force-dynamic";

/** Ranking por tipo de tratamento, a partir das avaliações registradas.
 *  As avaliações não guardam o prestador, então o recorte é o tratamento. */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let responses: { score: number; treatment: string | null }[] = [];
  let loadError = false;
  try {
    responses = await prisma.npsResponse.findMany({ where: { survey: unitScope(user) }, select: { score: true, treatment: true } });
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
      {loadError && <LoadError>Não foi possível carregar o ranking. Recarregue a página para tentar novamente.</LoadError>}
      <p className="text-sm text-slate-500 mb-3">Recorte por tipo de tratamento das avaliações registradas.</p>
      <div className="table-wrap">
        <SortTable
          className="min-w-[640px]"
          cols={["#", "Tratamento", "Detratores", "Neutros", "Promotores", "Total", "NPS"]}
          rows={rows.map((r, i) => [i + 1, r.name, r.detractors, r.neutrals, r.promoters, r.total, { v: r.nps, show: <b className="font-semibold">{r.nps ?? "—"}</b> }])}
          empty="Nenhuma avaliação registrada."
        />
      </div>
    </NpsShell>
  );
}
