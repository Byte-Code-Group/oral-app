import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

export const dynamic = "force-dynamic";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** Taxa de retorno mensal: opiniões sobre disparos, por mês/ano da campanha. */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let surveys: { month: number; year: number; opinions: number; emailShots: number; smsShots: number; whatsappShots: number; crcCalls: number }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ where: unitScope(user), orderBy: [{ year: "desc" }, { month: "desc" }] });
  } catch (e) {
    console.error("nps retorno mensal: falha ao carregar", e);
    loadError = true;
  }
  const byPeriod = new Map<string, { period: number; label: string; opinions: number; shots: number }>();
  for (const s of surveys) {
    const key = `${s.year}-${s.month}`;
    const cur = byPeriod.get(key) ?? { period: s.year * 100 + s.month, label: `${MONTHS[s.month - 1] ?? s.month}/${s.year}`, opinions: 0, shots: 0 };
    cur.opinions += s.opinions;
    cur.shots += s.emailShots + s.smsShots + s.whatsappShots + s.crcCalls;
    byPeriod.set(key, cur);
  }
  const rows = [...byPeriod.values()];

  return (
    <NpsShell title="Tx. de retorno mensal">
      {loadError && <LoadError>Não foi possível carregar a taxa de retorno. Recarregue a página para tentar novamente.</LoadError>}
      <div className="table-wrap">
        <SortTable
          className="min-w-[480px]"
          cols={["Mês", "Disparos", "Opiniões", "Taxa de retorno"]}
          rows={rows.map((r) => [{ v: r.period, show: r.label }, r.shots, r.opinions, r.shots > 0 ? { v: r.opinions / r.shots, show: `${((r.opinions / r.shots) * 100).toFixed(1).replace(".", ",")}%` } : null])}
          empty="Nenhuma campanha cadastrada."
        />
      </div>
    </NpsShell>
  );
}
