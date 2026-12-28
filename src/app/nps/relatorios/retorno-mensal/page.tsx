import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
  const byPeriod = new Map<string, { label: string; opinions: number; shots: number }>();
  for (const s of surveys) {
    const key = `${s.year}-${s.month}`;
    const cur = byPeriod.get(key) ?? { label: `${MONTHS[s.month - 1] ?? s.month}/${s.year}`, opinions: 0, shots: 0 };
    cur.opinions += s.opinions;
    cur.shots += s.emailShots + s.smsShots + s.whatsappShots + s.crcCalls;
    byPeriod.set(key, cur);
  }
  const rows = [...byPeriod.values()];

  return (
    <NpsShell title="Tx. de retorno mensal">
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar a taxa de retorno. Recarregue a página para tentar novamente.</p>}
      <div className="table-wrap">
        <table className="data-table min-w-[480px]">
          <thead><tr><th>Mês</th><th>Disparos</th><th>Opiniões</th><th>Taxa de retorno</th></tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="empty-cell">Nenhuma campanha cadastrada.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td>{r.shots}</td>
                <td>{r.opinions}</td>
                <td>{r.shots > 0 ? `${((r.opinions / r.shots) * 100).toFixed(1).replace(".", ",")}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NpsShell>
  );
}
