import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Relatório de ligações: total de ligações CRC das campanhas. */
export default async function Page() {
  await requireAuth("/nps/login");
  let surveys: { campaign: string; crcCalls: number; unit: { name: string } | null }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ include: { unit: true }, orderBy: { createdAt: "desc" } });
  } catch (e) {
    console.error("nps ligações: falha ao carregar", e);
    loadError = true;
  }
  const total = surveys.reduce((a, s) => a + s.crcCalls, 0);

  return (
    <NpsShell title="Relatório de ligações">
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar as ligações. Recarregue a página para tentar novamente.</p>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[480px]">
          <thead className="table-head"><tr><th>Campanha</th><th>Unidade</th><th>Ligações CRC</th></tr></thead>
          <tbody>
            {surveys.length === 0 ? (
              <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-500">Nenhuma campanha cadastrada.</td></tr>
            ) : surveys.map((s, i) => (
              <tr key={i} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{s.campaign}</td>
                <td className="px-3 py-2.5">{s.unit?.name ?? "—"}</td>
                <td className="px-3 py-2.5">{s.crcCalls}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-600 mt-3">Total de ligações: <b className="text-slate-900">{total}</b></p>
    </NpsShell>
  );
}
