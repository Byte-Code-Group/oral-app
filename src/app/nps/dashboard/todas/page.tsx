import Link from "next/link";
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonthName, currentYear } from "@/lib/utils";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

export const dynamic = "force-dynamic";

/** Dashboard NPS de todas as unidades: soma as campanhas cadastradas. */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let surveys: { opinions: number; detractors: number; neutrals: number; promoters: number; unit: { name: string } | null }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ where: unitScope(user), include: { unit: true }, orderBy: { createdAt: "desc" } });
  } catch (e) {
    console.error("nps todas unidades: falha ao carregar", e);
    loadError = true;
  }
  const sum = (k: "opinions" | "detractors" | "neutrals" | "promoters") => surveys.reduce((a, s) => a + s[k], 0);
  const total = sum("detractors") + sum("neutrals") + sum("promoters");
  const nps = total > 0 ? Math.round(((sum("promoters") - sum("detractors")) / total) * 100) : null;

  return (
    <NpsShell title={`Dashboard: Todas unidades · ${currentMonthName()}/${currentYear()}`}>
      {loadError && <LoadError>Não foi possível carregar os dados do NPS. Recarregue a página para tentar novamente.</LoadError>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {([["Opiniões", sum("opinions")], ["Detratores", sum("detractors")], ["Neutros", sum("neutrals")], ["Promotores", sum("promoters")]] as [string, number][]).map(([l, v]) => (
          <div key={l} className="card p-5 text-center">
            <div className="kpi-label">{l}</div>
            <div className="kpi-value">{v}</div>
          </div>
        ))}
      </div>
      <div className="card p-5 mt-4 text-center">
        <div className="text-sm text-slate-500">NPS geral</div>
        <div className="kpi-value">{nps ?? "—"}</div>
        <div className="text-sm text-slate-500">{total} respostas em {surveys.length} {surveys.length === 1 ? "campanha" : "campanhas"}</div>
      </div>
      {surveys.length > 0 && (
        <div className="table-wrap mt-4">
          <SortTable
            className="min-w-[520px]"
            cols={["Unidade", "Opiniões", "Detratores", "Neutros", "Promotores"]}
            rows={surveys.map((s) => [s.unit?.name, s.opinions, s.detractors, s.neutrals, s.promoters])}
          />
        </div>
      )}
      <Link href="/nps/dashboard" className="text-blue-600 text-sm hover:underline inline-block mt-4">Ver unidade selecionada</Link>
    </NpsShell>
  );
}
