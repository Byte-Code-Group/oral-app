import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Participantes por unidade: opiniões registradas por unidade. */
export default async function Page() {
  await requireAuth("/nps/login");
  let units: { name: string; npsSurveys: { opinions: number }[] }[] = [];
  let loadError = false;
  try {
    units = await prisma.unit.findMany({ include: { npsSurveys: true }, orderBy: { name: "asc" } });
  } catch (e) {
    console.error("nps participantes: falha ao carregar", e);
    loadError = true;
  }

  return (
    <NpsShell title="Participantes por unidade">
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar os participantes. Recarregue a página para tentar novamente.</p>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[400px]">
          <thead className="table-head"><tr><th>Unidade</th><th>Participantes (opiniões)</th></tr></thead>
          <tbody>
            {units.length === 0 ? (
              <tr><td colSpan={2} className="px-3 py-6 text-center text-slate-500">Nenhuma unidade cadastrada.</td></tr>
            ) : units.map((u) => (
              <tr key={u.name} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{u.name}</td>
                <td className="px-3 py-2.5">{u.npsSurveys.reduce((a, s) => a + s.opinions, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NpsShell>
  );
}
