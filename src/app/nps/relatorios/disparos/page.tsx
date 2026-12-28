import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Relatório de disparos: soma os disparos por canal das campanhas
 *  cadastradas e as respostas por origem. */
export default async function Page() {
  const user = await requireAuth("/nps/login");
  let surveys: { emailShots: number; smsShots: number; whatsappShots: number; crcCalls: number }[] = [];
  let byOrigin: { origin: string | null; _count: number }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany({ where: unitScope(user) });
    byOrigin = (await prisma.npsResponse.groupBy({ by: ["origin"], where: { survey: unitScope(user) }, _count: { _all: true } })).map((g) => ({ origin: g.origin, _count: g._count._all }));
  } catch (e) {
    console.error("nps disparos: falha ao carregar", e);
    loadError = true;
  }
  const sum = (k: "emailShots" | "smsShots" | "whatsappShots" | "crcCalls") => surveys.reduce((a, s) => a + s[k], 0);
  const answers = (needle: string) => byOrigin.filter((o) => (o.origin ?? "").toLowerCase().includes(needle)).reduce((a, o) => a + o._count, 0);
  const rows: [string, number, number][] = [
    ["E-mail", sum("emailShots"), answers("email")],
    ["SMS", sum("smsShots"), answers("sms")],
    ["WhatsApp", sum("whatsappShots"), answers("whats")],
    ["Ligações CRC", sum("crcCalls"), answers("call")],
  ];

  return (
    <NpsShell title="Relatório de disparos">
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar os disparos. Recarregue a página para tentar novamente.</p>}
      <div className="table-wrap">
        <table className="data-table min-w-[480px]">
          <thead><tr><th>Canal</th><th>Disparos</th><th>Respostas</th><th>Taxa de retorno</th></tr></thead>
          <tbody>
            {rows.map(([canal, disparos, respostas]) => (
              <tr key={canal}>
                <td>{canal}</td>
                <td>{disparos}</td>
                <td>{respostas}</td>
                <td>{disparos > 0 ? `${((respostas / disparos) * 100).toFixed(1).replace(".", ",")}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 mt-2">Disparos somados de {surveys.length} {surveys.length === 1 ? "campanha cadastrada" : "campanhas cadastradas"}.</p>
    </NpsShell>
  );
}
