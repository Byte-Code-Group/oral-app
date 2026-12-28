import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fmtDate } from "@/lib/utils";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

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
      {loadError && <LoadError>Não foi possível carregar as campanhas. Recarregue a página para tentar novamente.</LoadError>}
      <div className="table-wrap">
        <SortTable
          className="min-w-[520px]"
          cols={["Campanha", "Unidade", "Criada em", "Participantes"]}
          rows={campaigns.map((c) => [c.campaign, c.unit?.name, { v: c.createdAt.toISOString(), show: fmtDate(c.createdAt.toISOString()) }, c.opinions])}
          empty="Nenhuma campanha cadastrada."
        />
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
              <SortTable
                className="min-w-[480px]"
                cols={["Participante", "Unidade", "Nota", "Data"]}
                rows={participants.map((p) => [p.participantName, p.survey.unit?.name, { v: p.score, show: <b className="font-semibold">{p.score}</b> }, { v: p.date.toISOString(), show: fmtDate(p.date.toISOString()) }])}
              />
            </div>
          )
        )}
      </div>
    </NpsShell>
  );
}
