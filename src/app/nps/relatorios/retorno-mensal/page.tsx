import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** Taxa de retorno mensal: opiniões sobre disparos, por mês/ano da campanha. */
export default async function Page() {
  await requireAuth("/nps/login");
  let surveys: { month: number; year: number; opinions: number; emailShots: number; smsShots: number; whatsappShots: number; crcCalls: number }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ orderBy: [{ year: "desc" }, { month: "desc" }] });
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
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar a taxa de retorno. Recarregue a página para tentar novamente.</p>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[480px]">
          <thead className="table-head"><tr><th>Mês</th><th>Disparos</th><th>Opiniões</th><th>Taxa de retorno</th></tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="px-3 py-6 text-center text-slate-500">Nenhuma campanha cadastrada.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.label} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{r.label}</td>
                <td className="px-3 py-2.5">{r.shots}</td>
                <td className="px-3 py-2.5">{r.opinions}</td>
                <td className="px-3 py-2.5">{r.shots > 0 ? `${((r.opinions / r.shots) * 100).toFixed(1).replace(".", ",")}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NpsShell>
  );
}
