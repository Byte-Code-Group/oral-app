import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Responder pesquisa (CRC): campanhas cadastradas e busca de
 *  participantes que já avaliaram. */
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireAuth("/nps/login");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  let campaigns: { campaign: string; opinions: number; unit: { name: string } | null; createdAt: Date }[] = [];
  let participants: { participantName: string; score: number; date: Date; survey: { unit: { name: string } | null } }[] = [];
  let loadError = false;
  try {
    campaigns = await prisma.npsSurvey.findMany({ where: unitScope(user), include: { unit: true }, orderBy: { createdAt: "desc" } });
    if (q) {
      participants = await prisma.npsResponse.findMany({
        where: { participantName: { contains: q, mode: "insensitive" }, survey: unitScope(user) },
        include: { survey: { include: { unit: true } } },
        orderBy: { date: "desc" },
        take: 50,
      });
    }
  } catch (e) {
    console.error("nps responder: falha ao carregar", e);
    loadError = true;
  }

  return (
    <NpsShell title="Responder pesquisa">
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar as campanhas. Recarregue a página para tentar novamente.</p>}
      <div className="table-wrap">
        <table className="data-table min-w-[520px]">
          <thead><tr><th>Campanha</th><th>Unidade</th><th>Criada em</th><th>Participantes</th></tr></thead>
          <tbody>
            {campaigns.length === 0 ? (
              <tr><td colSpan={4} className="empty-cell">Nenhuma campanha cadastrada.</td></tr>
            ) : campaigns.map((c, i) => (
              <tr key={i}>
                <td>{c.campaign}</td>
                <td>{c.unit?.name ?? "—"}</td>
                <td>{fmtDate(c.createdAt.toISOString())}</td>
                <td>{c.opinions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-5 mt-4">
        <p className="card-title">Localizar um participante específico</p>
        <form method="get" className="flex gap-2 mt-3 flex-wrap">
          <input name="q" defaultValue={q} placeholder="Digite o nome do participante..." className="input-box !w-80 max-w-full" aria-label="Nome do participante" />
          <button type="submit" className="btn-primary">Pesquisar</button>
        </form>
        {q && (
          participants.length === 0 ? (
            <p className="empty-state">Nenhum participante encontrado para "{q}".</p>
          ) : (
            <div className="table-wrap mt-4">
              <table className="data-table min-w-[480px]">
                <thead><tr><th>Participante</th><th>Unidade</th><th>Nota</th><th>Data</th></tr></thead>
                <tbody>
                  {participants.map((p, i) => (
                    <tr key={i}>
                      <td>{p.participantName}</td>
                      <td>{p.survey.unit?.name ?? "—"}</td>
                      <td className="font-semibold">{p.score}</td>
                      <td>{fmtDate(p.date.toISOString())}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </NpsShell>
  );
}
