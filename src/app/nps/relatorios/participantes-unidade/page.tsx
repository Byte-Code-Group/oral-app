import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

export const dynamic = "force-dynamic";

/** Participantes por unidade: opiniões registradas por unidade. */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let units: { name: string; npsSurveys: { opinions: number }[] }[] = [];
  let loadError = false;
  try {
    units = await prisma.unit.findMany({ where: { id: unitScope(user).unitId }, include: { npsSurveys: true }, orderBy: { name: "asc" } });
  } catch (e) {
    console.error("nps participantes: falha ao carregar", e);
    loadError = true;
  }

  return (
    <NpsShell title="Participantes por unidade">
      {loadError && <LoadError>Não foi possível carregar os participantes. Recarregue a página para tentar novamente.</LoadError>}
      <div className="table-wrap">
        <SortTable
          className="min-w-[400px]"
          cols={["Unidade", "Participantes (opiniões)"]}
          rows={units.map((u) => [u.name, u.npsSurveys.reduce((a, s) => a + s.opinions, 0)])}
          empty="Nenhuma unidade cadastrada."
        />
      </div>
    </NpsShell>
  );
}
