import Link from "next/link";
import { Star } from "lucide-react";
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { currentMonthName, currentYear, fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Dashboard NPS da unidade: números vêm da campanha cadastrada; os
 *  percentuais são calculados dos contadores, nunca fixos no código. */
export default async function NpsDashboard() {
  await requireAuth("/nps/login");
  let survey = null;
  let responses: { participantName: string; score: number; comment: string | null; origin: string | null; treatment: string | null; date: Date }[] = [];
  let loadError = false;
  try {
    survey = await prisma.npsSurvey.findFirst({ orderBy: { createdAt: "desc" }, include: { unit: true } });
    if (survey) {
      responses = await prisma.npsResponse.findMany({ where: { surveyId: survey.id }, orderBy: { date: "desc" }, take: 10 });
    }
  } catch (e) {
    console.error("nps dashboard: falha ao carregar", e);
    loadError = true;
  }

  const s = survey ?? { opinions: 0, emailShots: 0, smsShots: 0, whatsappShots: 0, crcCalls: 0, detractors: 0, neutrals: 0, promoters: 0, nps: 0 };
  const total = s.detractors + s.neutrals + s.promoters;
  const pct = (v: number) => (total > 0 ? `${((v / total) * 100).toFixed(1).replace(".", ",")}%` : "—");
  const unitName = survey?.unit?.name ?? "Unidade selecionada";
  const cards: [string, number, string][] = [
    ["Opiniões", s.opinions, "/nps/relatorios/notas"],
    ["Disparos e-mail", s.emailShots, "/nps/relatorios/disparos"],
    ["Disparos SMS", s.smsShots, "/nps/relatorios/disparos"],
    ["Disparos WhatsApp", s.whatsappShots, "/nps/relatorios/disparos"],
    ["Ligações CRC", s.crcCalls, "/nps/callcenter/responder"],
  ];
  const groups: [string, number, string, string][] = [
    ["Detratores", s.detractors, pct(s.detractors), "bg-red-500"],
    ["Neutros", s.neutrals, pct(s.neutrals), "bg-amber-400"],
    ["Promotores", s.promoters, pct(s.promoters), "bg-emerald-500"],
  ];

  return (
    <NpsShell title={`Dashboard: ${unitName} · ${currentMonthName()}/${currentYear()}`}>
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar os dados do NPS. Recarregue a página para tentar novamente.</p>}
      {!survey && !loadError && <p role="status" className="rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm px-3 py-2 mb-4">Nenhuma campanha de NPS cadastrada ainda. Os números abaixo ficam zerados até a primeira campanha ser registrada.</p>}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {cards.map(([label, v, href]) => (
          <div key={label} className="card p-4">
            <div className="text-2xl font-bold text-slate-900">{v}</div>
            <div className="text-sm text-slate-500">{label}</div>
            <Link href={href} className="text-blue-600 text-xs hover:underline">ver detalhes</Link>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        {groups.map(([l, v, p]) => (
          <div key={l} className="card p-4 text-center">
            <div className="text-sm text-slate-500">{l}</div>
            <div className="text-3xl font-bold text-blue-600">{v}</div>
            <div className="text-sm text-slate-500">{p}</div>
          </div>
        ))}
        <div className="card p-4 text-center">
          <div className="text-sm text-slate-500">NPS</div>
          <div className="text-3xl font-bold text-blue-600">{total > 0 ? s.nps : "—"}</div>
          <div className="text-sm text-slate-500">{total} respostas</div>
        </div>
      </div>
      <div className="card p-4 mt-4">
        <h3 className="font-semibold text-slate-900">Distribuição das opiniões</h3>
        {total === 0 ? (
          <p className="text-sm text-slate-500 mt-2">Sem respostas registradas no período.</p>
        ) : (
          <>
            <div className="flex h-4 rounded-full overflow-hidden mt-3" role="img" aria-label={`Detratores ${pct(s.detractors)}, neutros ${pct(s.neutrals)}, promotores ${pct(s.promoters)}`}>
              {groups.map(([l, v, , color]) => (
                <div key={l} className={color} style={{ width: `${(v / total) * 100}%` }} />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-slate-600">
              {groups.map(([l, , p, color]) => (
                <span key={l} className="inline-flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${color}`} />{l}: {p}</span>
              ))}
            </div>
          </>
        )}
      </div>
      <h2 className="text-lg font-semibold text-slate-900 mt-6 mb-2">Avaliações recentes</h2>
      {responses.length === 0 ? (
        <p className="text-slate-500">Nenhuma avaliação registrada.</p>
      ) : responses.map((r, i) => (
        <div key={i} className="card p-4 mb-2">
          <p className="text-slate-900"><b>{r.participantName}</b> fez uma avaliação — {r.score} <Star size={14} className="inline text-amber-500" /> <span className="text-slate-500 text-sm">em {fmtDate(r.date.toISOString())}</span></p>
          {r.comment && <p className="text-sm text-slate-600 mt-1">{r.comment}</p>}
          <div className="flex gap-2 text-xs mt-2">
            {r.origin && <span className="bg-slate-100 text-slate-600 rounded-full px-2 py-0.5">{r.origin}</span>}
            {r.treatment && <span className="bg-slate-100 text-slate-600 rounded-full px-2 py-0.5">{r.treatment}</span>}
          </div>
        </div>
      ))}
    </NpsShell>
  );
}
