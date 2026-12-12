import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Responder pesquisa (CRC): campanhas cadastradas e busca de
 *  participantes que já avaliaram. */
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAuth("/nps/login");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  let campaigns: { campaign: string; opinions: number; unit: { name: string } | null; createdAt: Date }[] = [];
  let participants: { participantName: string; score: number; date: Date; survey: { unit: { name: string } | null } }[] = [];
  let loadError = false;
  try {
    campaigns = await prisma.npsSurvey.findMany({ include: { unit: true }, orderBy: { createdAt: "desc" } });
    if (q) {
      participants = await prisma.npsResponse.findMany({
        where: { participantName: { contains: q, mode: "insensitive" } },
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
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar as campanhas. Recarregue a página para tentar novamente.</p>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[520px]">
          <thead className="table-head"><tr><th>Campanha</th><th>Unidade</th><th>Criada em</th><th>Participantes</th></tr></thead>
          <tbody>
            {campaigns.length === 0 ? (
              <tr><td colSpan={4} className="px-3 py-6 text-center text-slate-500">Nenhuma campanha cadastrada.</td></tr>
            ) : campaigns.map((c, i) => (
              <tr key={i} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{c.campaign}</td>
                <td className="px-3 py-2.5">{c.unit?.name ?? "—"}</td>
                <td className="px-3 py-2.5">{fmtDate(c.createdAt.toISOString())}</td>
                <td className="px-3 py-2.5">{c.opinions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-4 mt-4">
        <p className="font-semibold text-slate-900">Localizar um participante específico</p>
        <form method="get" className="flex gap-2 mt-3 flex-wrap">
          <input name="q" defaultValue={q} placeholder="Digite o nome do participante..." className="input-box !w-80 max-w-full" aria-label="Nome do participante" />
          <button type="submit" className="btn-primary text-sm">Pesquisar</button>
        </form>
        {q && (
          participants.length === 0 ? (
            <p className="text-slate-500 text-sm mt-4">Nenhum participante encontrado para "{q}".</p>
          ) : (
            <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80">
              <table className="w-full text-sm min-w-[480px]">
                <thead className="table-head"><tr><th>Participante</th><th>Unidade</th><th>Nota</th><th>Data</th></tr></thead>
                <tbody>
                  {participants.map((p, i) => (
                    <tr key={i} className="table-row border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2.5">{p.participantName}</td>
                      <td className="px-3 py-2.5">{p.survey.unit?.name ?? "—"}</td>
                      <td className="px-3 py-2.5 font-semibold">{p.score}</td>
                      <td className="px-3 py-2.5">{fmtDate(p.date.toISOString())}</td>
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
