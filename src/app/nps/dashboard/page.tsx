
import Link from "next/link";
import NpsShell from "@/components/NpsShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { currentMonthName, currentYear } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function NpsDashboard() {
  await requireAuth("/nps/login");
  let s = { opinions: 21, emailShots: 18, smsShots: 0, whatsappShots: 92, crcCalls: 4, detractors: 4, neutrals: 3, promoters: 14, nps: 48 };
  let responses: { participantName: string; score: number; comment: string | null; origin: string | null; treatment: string | null }[] = [];
  try { const survey = await prisma.npsSurvey.findFirst({ orderBy: { createdAt: "desc" } }); if (survey) s = survey; responses = await prisma.npsResponse.findMany({ take: 10 }); } catch { /* seed padrão */ }
  const cards = [["Opniões", s.opinions, "/nps/relatorios/notas"], ["Disparos email", s.emailShots, "/nps/relatorios/disparos"], ["Disparos SMS", s.smsShots, "/nps/relatorios/disparos"], ["Disparos Whatsapp", s.whatsappShots, "/nps/relatorios/disparos"], ["Ligações CRC", s.crcCalls, "/nps/callcenter/responder"]];
  return (<NpsShell title={`Dashboard: OralDents - Arcos ${currentMonthName()}/${currentYear()}`}>
    <div className="grid md:grid-cols-5 gap-3">{cards.map(([label, v, href]) => (<div key={label as string} className="card p-4"><div className="text-2xl">{v}</div><div className="text-sm text-slate-500">{label}</div><Link href={href as string} className="text-blue-600 text-xs underline">ver detalhes</Link></div>))}</div>
    <div className="grid md:grid-cols-4 gap-3 mt-4">{[["DETRATORES", s.detractors, "19%"], ["NEUTROS", s.neutrals, "14,3%"], ["PROMOTORES", s.promoters, "66,7%"], ["NPS", s.nps, ""]].map(([l, v, p]) => (<div key={l as string} className="card p-4 text-center"><div className="text-sm">{l}</div><div className="text-3xl text-blue-600">{v}</div><div className="text-sm text-slate-500">{p}</div></div>))}</div>
    <div className="grid md:grid-cols-2 gap-3 mt-4">
      <div className="card p-4"><h3 className="font-semibold">Opiniões por mês</h3><p className="text-sm text-slate-500">Jan–Dez: %Detratores / %Neutros / %Promotores (barras). Dezembro: 19% / 14,3% / 66,7%.</p><div className="flex gap-1 mt-2 h-16 items-end"><div className="bg-red-500 w-8" style={{ height: "19%" }} /><div className="bg-yellow-400 w-8" style={{ height: "14%" }} /><div className="bg-green-500 w-8" style={{ height: "67%" }} /></div></div>
      <div className="card p-4"><h3 className="font-semibold">Evolução do NPS</h3><p className="text-sm text-slate-500">Linha/área Jan–Dez. NPS de dezembro: 48.</p></div>
      <div className="card p-4"><h3 className="font-semibold">Participantes por categoria</h3><p className="text-sm text-slate-500">P_SEM_TRATAMENTO / P_ORCADOS / P_APROVADOS / P_CONCLUIDOS.</p></div>
      <div className="card p-4"><h3 className="font-semibold">Origem das avaliações</h3><p className="text-sm text-slate-500">CALL / WHATS / EMAIL / APP (donut).</p></div>
    </div>
    <h2 className="text-lg mt-6 mb-2">Avaliações recentes</h2>
    {responses.length === 0 ? <p className="text-slate-500">Nenhum item encontrado</p> : responses.map((r, i) => (<div key={i} className="card p-3 mb-2"><b>{r.participantName}</b> fez uma avaliação — {r.score} ★ <span className="text-slate-500 text-sm">há 3 dias</span><p className="text-sm">{r.comment}</p><div className="flex gap-2 text-xs mt-1"><span className="bg-gray-100 rounded px-2 py-0.5">{r.origin}</span><span className="bg-gray-100 rounded px-2 py-0.5">{r.treatment}</span></div></div>))}
  </NpsShell>);
}
