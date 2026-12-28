import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

export const dynamic = "force-dynamic";

/** Relatório de ligações: total de ligações CRC das campanhas. */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let surveys: { campaign: string; crcCalls: number; unit: { name: string } | null }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ where: unitScope(user), include: { unit: true }, orderBy: { createdAt: "desc" } });
  } catch (e) {
    console.error("nps ligações: falha ao carregar", e);
    loadError = true;
  }
  const total = surveys.reduce((a, s) => a + s.crcCalls, 0);

  return (
    <NpsShell title="Relatório de ligações">
      {loadError && <LoadError>Não foi possível carregar as ligações. Recarregue a página para tentar novamente.</LoadError>}
      <div className="table-wrap">
        <SortTable
          className="min-w-[480px]"
          cols={["Campanha", "Unidade", "Ligações CRC"]}
          rows={surveys.map((s) => [s.campaign, s.unit?.name, s.crcCalls])}
          empty="Nenhuma campanha cadastrada."
        />
      </div>
      <p className="text-sm text-slate-600 mt-3">Total de ligações: <b className="text-slate-900">{total}</b></p>
    </NpsShell>
  );
}
