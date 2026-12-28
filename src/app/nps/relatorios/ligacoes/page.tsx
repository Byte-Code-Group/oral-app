import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar as ligações. Recarregue a página para tentar novamente.</p>}
      <div className="table-wrap">
        <table className="data-table min-w-[480px]">
          <thead><tr><th>Campanha</th><th>Unidade</th><th>Ligações CRC</th></tr></thead>
          <tbody>
            {surveys.length === 0 ? (
              <tr><td colSpan={3} className="empty-cell">Nenhuma campanha cadastrada.</td></tr>
            ) : surveys.map((s, i) => (
              <tr key={i}>
                <td>{s.campaign}</td>
                <td>{s.unit?.name ?? "—"}</td>
                <td>{s.crcCalls}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-600 mt-3">Total de ligações: <b className="text-slate-900">{total}</b></p>
    </NpsShell>
  );
}
