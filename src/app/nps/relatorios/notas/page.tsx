import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Relatório de notas: lista as avaliações registradas, com resumo
 *  calculado das notas (detratores 0-6, neutros 7-8, promotores 9-10). */
export default async function Page() {
  await requireAuth("/nps/login");
  let responses: { date: Date; participantName: string; motive: string | null; score: number; comment: string | null; survey: { unit: { name: string } | null } }[] = [];
  let loadError = false;
  try {
    responses = await prisma.npsResponse.findMany({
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
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar as notas. Recarregue a página para tentar novamente.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {([["Detratores", detractors], ["Neutros", neutrals], ["Promotores", promoters], ["NPS", nps ?? "—"]] as [string, number | string][]).map(([l, v]) => (
          <div key={l} className="card p-4 text-center">
            <div className="text-sm text-slate-500">{l}</div>
            <div className="text-2xl font-bold text-blue-600">{v}</div>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="table-head"><tr><th>Data</th><th>Nome</th><th>Unidade</th><th>Motivo</th><th>Nota</th><th>Comentário</th></tr></thead>
          <tbody>
            {responses.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">Nenhuma nota registrada.</td></tr>
            ) : responses.map((r, i) => (
              <tr key={i} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{fmtDate(r.date.toISOString())}</td>
                <td className="px-3 py-2.5">{r.participantName}</td>
                <td className="px-3 py-2.5">{r.survey.unit?.name ?? "—"}</td>
                <td className="px-3 py-2.5">{r.motive ?? "—"}</td>
                <td className="px-3 py-2.5 font-semibold">{r.score}</td>
                <td className="px-3 py-2.5">{r.comment ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 mt-2">{total} {total === 1 ? "avaliação" : "avaliações"} listadas (até 200 mais recentes).</p>
    </NpsShell>
  );
}
