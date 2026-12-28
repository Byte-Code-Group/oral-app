import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LoadError from "@/components/LoadError";
import SortTable from "@/components/SortTable";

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
      {loadError && <LoadError>Não foi possível carregar os disparos. Recarregue a página para tentar novamente.</LoadError>}
      <div className="table-wrap">
        <SortTable
          className="min-w-[480px]"
          cols={["Canal", "Disparos", "Respostas", "Taxa de retorno"]}
          rows={rows.map(([canal, disparos, respostas]) => [canal, disparos, respostas, disparos > 0 ? { v: respostas / disparos, show: `${((respostas / disparos) * 100).toFixed(1).replace(".", ",")}%` } : null])}
        />
      </div>
      <p className="text-xs text-slate-500 mt-2">Disparos somados de {surveys.length} {surveys.length === 1 ? "campanha cadastrada" : "campanhas cadastradas"}.</p>
    </NpsShell>
  );
}
