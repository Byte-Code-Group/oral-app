import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Relatório de notas: lista as avaliações registradas, com resumo
 *  calculado das notas (detratores 0-6, neutros 7-8, promotores 9-10). */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let responses: { date: Date; participantName: string; motive: string | null; score: number; comment: string | null; survey: { unit: { name: string } | null } }[] = [];
  let loadError = false;
  try {
    responses = await prisma.npsResponse.findMany({
      where: { survey: unitScope(user) },
      orderBy: { date: "desc" },
      take: 200,
      include: { survey: { include: { unit: true } } },
    });
  } catch (e) {
    console.error("nps notas: falha ao carregar", e);
    loadError = true;
  }
  const detractors = responses.filter((r) => r.score <= 6).length;
  const neutrals = responses.filter((r) => r.score >= 7 && r.score <= 8).length;
  const promoters = responses.filter((r) => r.score >= 9).length;
  const total = responses.length;
  const nps = total > 0 ? Math.round(((promoters - detractors) / total) * 100) : null;

  return (
    <NpsShell title="Relatório de Notas">
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar as notas. Recarregue a página para tentar novamente.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {([["Detratores", detractors], ["Neutros", neutrals], ["Promotores", promoters], ["NPS", nps ?? "—"]] as [string, number | string][]).map(([l, v]) => (
          <div key={l} className="card p-5 text-center">
            <div className="kpi-label">{l}</div>
            <div className="kpi-value">{v}</div>
          </div>
        ))}
      </div>
      <div className="table-wrap mt-4">
        <table className="data-table min-w-[640px]">
          <thead><tr><th>Data</th><th>Nome</th><th>Unidade</th><th>Motivo</th><th>Nota</th><th>Comentário</th></tr></thead>
          <tbody>
            {responses.length === 0 ? (
              <tr><td colSpan={6} className="empty-cell">Nenhuma nota registrada.</td></tr>
            ) : responses.map((r, i) => (
              <tr key={i}>
                <td>{fmtDate(r.date.toISOString())}</td>
                <td>{r.participantName}</td>
                <td>{r.survey.unit?.name ?? "—"}</td>
                <td>{r.motive ?? "—"}</td>
                <td className="font-semibold">{r.score}</td>
                <td>{r.comment ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 mt-2">{total} {total === 1 ? "avaliação" : "avaliações"} listadas (até 200 mais recentes).</p>
    </NpsShell>
  );
}
