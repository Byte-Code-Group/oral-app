import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Ranking das unidades pelo NPS das campanhas cadastradas. */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let surveys: { detractors: number; neutrals: number; promoters: number; unit: { name: string } | null }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ where: unitScope(user), include: { unit: true } });
  } catch (e) {
    console.error("nps ranking: falha ao carregar", e);
    loadError = true;
  }
  const byUnit = new Map<string, { detractors: number; neutrals: number; promoters: number }>();
  for (const s of surveys) {
    const name = s.unit?.name ?? "Sem unidade";
    const cur = byUnit.get(name) ?? { detractors: 0, neutrals: 0, promoters: 0 };
    cur.detractors += s.detractors;
    cur.neutrals += s.neutrals;
    cur.promoters += s.promoters;
    byUnit.set(name, cur);
  }
  const rows = [...byUnit.entries()]
    .map(([name, v]) => {
      const total = v.detractors + v.neutrals + v.promoters;
      return { name, ...v, total, nps: total > 0 ? Math.round(((v.promoters - v.detractors) / total) * 100) : null };
    })
    .sort((a, b) => (b.nps ?? -999) - (a.nps ?? -999));

  return (
    <NpsShell title="Ranking das unidades">
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar o ranking. Recarregue a página para tentar novamente.</p>}
      <div className="table-wrap">
        <table className="data-table min-w-[640px]">
          <thead><tr><th>#</th><th>Unidade</th><th>Detratores</th><th>Neutros</th><th>Promotores</th><th>Total de respostas</th><th>NPS</th></tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="empty-cell">Nenhuma campanha cadastrada.</td></tr>
            ) : rows.map((r, i) => (
              <tr key={r.name}>
                <td>{i + 1}</td>
                <td>{r.name}</td>
                <td>{r.detractors}</td>
                <td>{r.neutrals}</td>
                <td>{r.promoters}</td>
                <td>{r.total}</td>
                <td className="font-semibold">{r.nps ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NpsShell>
  );
}
