import Link from "next/link";
import { Star } from "lucide-react";
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { getCurrentUnitId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonth, currentYear, fmtDate } from "@/lib/utils";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export const dynamic = "force-dynamic";

/** Dashboard NPS da unidade: números vêm da campanha cadastrada; os
 *  percentuais são calculados dos contadores, nunca fixos no código. */
export default async function NpsDashboard({ searchParams }: { searchParams: Promise<{ mes?: string; ano?: string }> }) {
  await requireAuth("/nps/login");
  // Unidade = a selecionada (cookie do ERP/NPS); período = ?mes&ano, padrão mês atual.
  const sp = await searchParams;
  const mes = Number(sp.mes) >= 1 && Number(sp.mes) <= 12 ? Number(sp.mes) : currentMonth();
  const ano = Number(sp.ano) > 2000 ? Number(sp.ano) : currentYear();
  const unitId = await getCurrentUnitId();
  let unitLabel: string | null = null;
  let survey = null;
  let responses: { participantName: string; score: number; comment: string | null; origin: string | null; treatment: string | null; date: Date }[] = [];
  let loadError = false;
  try {
    survey = await prisma.npsSurvey.findFirst({ where: { unitId: unitId ?? undefined, month: mes, year: ano }, orderBy: { createdAt: "desc" }, include: { unit: true } });
    if (unitId) unitLabel = (await prisma.unit.findUnique({ where: { id: unitId }, select: { name: true } }))?.name ?? null;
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
  const unitName = survey?.unit?.name ?? unitLabel ?? "Unidade selecionada";
  const cards: [string, number, string][] = [
    ["Opiniões", s.opinions, "/nps/relatorios/notas"],
    ["Disparos e-mail", s.emailShots, "/nps/relatorios/disparos"],
    ["Disparos SMS", s.smsShots, "/nps/relatorios/disparos"],
    ["Disparos WhatsApp", s.whatsappShots, "/nps/relatorios/disparos"],
    ["Ligações CRC", s.crcCalls, "/nps/callcenter/responder"],
  ];
  const groups: [string, number, string, string, string][] = [
    ["Detratores", s.detractors, pct(s.detractors), "bg-red-500", "!text-red-600"],
    ["Neutros", s.neutrals, pct(s.neutrals), "bg-amber-400", "!text-amber-600"],
    ["Promotores", s.promoters, pct(s.promoters), "bg-emerald-500", "!text-emerald-600"],
  ];

  return (
    <NpsShell title={`Dashboard: ${unitName} · ${MONTHS[mes - 1]}/${ano}`}>
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar os dados do NPS. Recarregue a página para tentar novamente.</p>}
      {!survey && !loadError && <p role="status" className="alert alert-info mb-4">Nenhuma campanha de NPS desta unidade em {MONTHS[mes - 1]}/{ano}. Troque a unidade ou o período em “Trocar Unidade”.</p>}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {cards.map(([label, v, href]) => (
          <div key={label} className="card card-hover p-5">
            <div className="kpi-value">{v}</div>
            <div className="kpi-label mt-1">{label}</div>
            <Link href={href} className="text-blue-600 text-xs font-medium hover:underline">ver detalhes</Link>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
        {groups.map(([l, v, p, , text]) => (
          <div key={l} className="card p-5 text-center">
            <div className="kpi-label">{l}</div>
            <div className={`kpi-value mt-1 ${text}`}>{v}</div>
            <div className="kpi-sub mt-1">{p}</div>
          </div>
        ))}
        <div className="card p-5 text-center">
          <div className="kpi-label">NPS</div>
          <div className="kpi-value mt-1 !text-blue-600">{total > 0 ? s.nps : "—"}</div>
          <div className="kpi-sub mt-1">{total} respostas</div>
        </div>
      </div>
      <div className="card p-5 mt-4">
        <h3 className="card-title">Distribuição das opiniões</h3>
        {total === 0 ? (
          <p className="empty-state">Sem respostas registradas no período.</p>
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
      <h2 className="section-title mt-6 mb-2">Avaliações recentes</h2>
      {responses.length === 0 ? (
        <div className="card empty-state">Nenhuma avaliação registrada.</div>
      ) : responses.map((r, i) => (
        <div key={i} className="card p-5 mb-3">
          <p className="text-slate-900"><b>{r.participantName}</b> fez uma avaliação — {r.score} <Star size={14} className="inline text-amber-500" /> <span className="text-slate-500 text-sm">em {fmtDate(r.date.toISOString())}</span></p>
          {r.comment && <p className="text-sm text-slate-600 mt-1">{r.comment}</p>}
          <div className="flex gap-2 text-xs mt-2">
            {r.origin && <span className="pill pill-neutral">{r.origin}</span>}
            {r.treatment && <span className="pill pill-neutral">{r.treatment}</span>}
          </div>
        </div>
      ))}
    </NpsShell>
  );
}
