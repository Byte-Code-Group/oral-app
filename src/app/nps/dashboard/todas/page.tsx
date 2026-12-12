import Link from "next/link";
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { currentMonthName, currentYear } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Dashboard NPS de todas as unidades: soma as campanhas cadastradas. */
export default async function Page() {
  await requireAuth("/nps/login");
  let surveys: { opinions: number; detractors: number; neutrals: number; promoters: number; unit: { name: string } | null }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ include: { unit: true }, orderBy: { createdAt: "desc" } });
  } catch (e) {
    console.error("nps todas unidades: falha ao carregar", e);
    loadError = true;
  }
  const sum = (k: "opinions" | "detractors" | "neutrals" | "promoters") => surveys.reduce((a, s) => a + s[k], 0);
  const total = sum("detractors") + sum("neutrals") + sum("promoters");
  const nps = total > 0 ? Math.round(((sum("promoters") - sum("detractors")) / total) * 100) : null;

  return (
    <NpsShell title={`Dashboard: Todas unidades · ${currentMonthName()}/${currentYear()}`}>
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar os dados do NPS. Recarregue a página para tentar novamente.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {([["Opiniões", sum("opinions")], ["Detratores", sum("detractors")], ["Neutros", sum("neutrals")], ["Promotores", sum("promoters")]] as [string, number][]).map(([l, v]) => (
          <div key={l} className="card p-4 text-center">
            <div className="text-sm text-slate-500">{l}</div>
            <div className="text-3xl font-bold text-blue-600">{v}</div>
          </div>
        ))}
      </div>
      <div className="card p-4 mt-4 text-center">
        <div className="text-sm text-slate-500">NPS geral</div>
        <div className="text-4xl font-bold text-blue-600">{nps ?? "—"}</div>
        <div className="text-sm text-slate-500">{total} respostas em {surveys.length} {surveys.length === 1 ? "campanha" : "campanhas"}</div>
      </div>
      {surveys.length > 0 && (
        <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80 bg-white">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="table-head"><tr><th>Unidade</th><th>Opiniões</th><th>Detratores</th><th>Neutros</th><th>Promotores</th></tr></thead>
            <tbody>
              {surveys.map((s, i) => (
                <tr key={i} className="table-row border-b border-slate-100 last:border-0">
                  <td className="px-3 py-2.5">{s.unit?.name ?? "—"}</td>
                  <td className="px-3 py-2.5">{s.opinions}</td>
                  <td className="px-3 py-2.5">{s.detractors}</td>
                  <td className="px-3 py-2.5">{s.neutrals}</td>
                  <td className="px-3 py-2.5">{s.promoters}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Link href="/nps/dashboard" className="text-blue-600 text-sm hover:underline inline-block mt-4">Ver unidade selecionada</Link>
    </NpsShell>
  );
}
