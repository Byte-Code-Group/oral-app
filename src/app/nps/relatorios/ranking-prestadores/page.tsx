import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar o ranking. Recarregue a página para tentar novamente.</p>}
      <p className="text-sm text-slate-500 mb-3">Recorte por tipo de tratamento das avaliações registradas.</p>
      <div className="table-wrap">
        <table className="data-table min-w-[640px]">
          <thead><tr><th>#</th><th>Tratamento</th><th>Detratores</th><th>Neutros</th><th>Promotores</th><th>Total</th><th>NPS</th></tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="empty-cell">Nenhuma avaliação registrada.</td></tr>
            ) : rows.map((r, i) => (
              <tr key={r.name}>
                <td>{i + 1}</td>
                <td>{r.name}</td>
                <td>{r.detractors}</td>
                <td>{r.neutrals}</td>
                <td>{r.promoters}</td>
                <td>{r.total}</td>
                <td className="font-semibold">{r.nps ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NpsShell>
  );
}
