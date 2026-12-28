import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar os participantes. Recarregue a página para tentar novamente.</p>}
      <div className="table-wrap">
        <table className="data-table min-w-[400px]">
          <thead><tr><th>Unidade</th><th>Participantes (opiniões)</th></tr></thead>
          <tbody>
            {units.length === 0 ? (
              <tr><td colSpan={2} className="empty-cell">Nenhuma unidade cadastrada.</td></tr>
            ) : units.map((u) => (
              <tr key={u.name}>
                <td>{u.name}</td>
                <td>{u.npsSurveys.reduce((a, s) => a + s.opinions, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NpsShell>
  );
}
