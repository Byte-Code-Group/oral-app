import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Relatório de disparos: soma os disparos por canal das campanhas
 *  cadastradas e as respostas por origem. */
export default async function Page() {
  await requireAuth("/nps/login");
  let surveys: { emailShots: number; smsShots: number; whatsappShots: number; crcCalls: number }[] = [];
  let byOrigin: { origin: string | null; _count: number }[] = [];
  let loadError = false;
  try {
    surveys = await prisma.npsSurvey.findMany();
    byOrigin = (await prisma.npsResponse.groupBy({ by: ["origin"], _count: { _all: true } })).map((g) => ({ origin: g.origin, _count: g._count._all }));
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
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar os disparos. Recarregue a página para tentar novamente.</p>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full text-sm min-w-[480px]">
          <thead className="table-head"><tr><th>Canal</th><th>Disparos</th><th>Respostas</th><th>Taxa de retorno</th></tr></thead>
          <tbody>
            {rows.map(([canal, disparos, respostas]) => (
              <tr key={canal} className="table-row border-b border-slate-100 last:border-0">
                <td className="px-3 py-2.5">{canal}</td>
                <td className="px-3 py-2.5">{disparos}</td>
                <td className="px-3 py-2.5">{respostas}</td>
                <td className="px-3 py-2.5">{disparos > 0 ? `${((respostas / disparos) * 100).toFixed(1).replace(".", ",")}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 mt-2">Disparos somados de {surveys.length} {surveys.length === 1 ? "campanha cadastrada" : "campanhas cadastradas"}.</p>
    </NpsShell>
  );
}
