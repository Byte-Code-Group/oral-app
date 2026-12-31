import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { requireUnit } from "@/lib/requireAuth";
import DashboardModules from "./DashboardModules";
import { statusStyle } from "@/lib/statusStyles";
import { monthStartISO, todayISO } from "@/lib/utils";
import { fmtTime24 } from "@/lib/masks";
import {
  CalendarDays, CalendarPlus, Receipt, Star, Target, TrendingDown, TrendingUp,
  UserPlus, Users, Wallet,
} from "lucide-react";

export const dynamic = "force-dynamic";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");

/** Agenda e pagamentos guardam só o dia, à meia-noite UTC. */
function utcDay(iso: string) { return new Date(`${iso}T00:00:00.000Z`); }
function addDays(d: Date, n: number) { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; }
function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }

type Upcoming = { id: string; date: string; time: string; status: string; procedureName: string | null; clientName: string; professionalName: string };


function variation(cur: number, prev: number): { label: string; up: boolean | null } {
  if (prev === 0) return cur > 0 ? { label: "novo", up: true } : { label: "—", up: null };
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { label: `${pct > 0 ? "+" : ""}${pct}%`, up: pct >= 0 };
}

export default async function InicioPage() {
  const user = await getCurrentUser();
  const unit = await requireUnit();
  const userName = user?.displayName ?? "Gestao";
  const unitId = unit?.id ?? null;

  const now = new Date();
  const todayStart = utcDay(todayISO());
  const tomorrowStart = addDays(todayStart, 1);
  const monthStart = startOfMonth(now);
  const prevMonthStart = startOfMonth(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const weekStart = addDays(todayStart, -6);
  const monthAgo = addDays(todayStart, -29);

  let favs: string[] = [];
  let todayCount = 0;
  let todayDone = 0;
  let revenue = 0;
  let revenuePrev = 0;
  let clientsCount = 0;
  let clientsNew = 0;
  let leadsMonth = 0;
  let leadsPrev = 0;
  let chart7: { label: string; count: number }[] = [];
  let donut: { status: string; count: number }[] = [];
  let upcoming: Upcoming[] = [];
  let nps: { score: number; opinions: number; campaign: string; month: number; year: number } | null = null;
  let overdueReceivable = 0;
  let overdueCount = 0;
  let birthdaysMonth = 0;
  let birthdaysToday = 0;
  let lowStock = 0;
  let leadsNew = 0;
  let leadReturnsToday = 0;

  try {
    if (user) favs = (await prisma.favoriteModule.findMany({ where: { userId: user.id } })).map((f) => f.module);

    const whereUnit = unitId ? { unitId } : {};
    const [todayAppts, monthAppts, weekAppts, upcomingRaw, rev, revPrev, cCount, cNew, lMonth, lPrev, npsRow, overdueInst, birthdayClients, lowStockProducts, newLeads, returnLeads] = await Promise.all([
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: todayStart, lt: tomorrowStart } } }),
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: monthAgo, lt: tomorrowStart } }, select: { status: true } }),
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: weekStart, lt: tomorrowStart } }, select: { date: true } }),
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: todayStart } }, include: { client: true, professional: true }, orderBy: [{ date: "asc" }, { time: "asc" }], take: 6 }),
      prisma.financialTransaction.aggregate({ _sum: { amount: true }, where: { ...whereUnit, kind: "Receita", status: "Pago", paidDate: { gte: utcDay(monthStartISO()), lt: utcDay(monthStartISO(-1)) } } }),
      prisma.financialTransaction.aggregate({ _sum: { amount: true }, where: { ...whereUnit, kind: "Receita", status: "Pago", paidDate: { gte: utcDay(monthStartISO(1)), lt: utcDay(monthStartISO()) } } }),
      prisma.client.count({ where: whereUnit }),
      prisma.client.count({ where: { ...whereUnit, createdAt: { gte: monthStart } } }),
      prisma.lead.count({ where: { ...whereUnit, createdAt: { gte: monthStart } } }),
      prisma.lead.count({ where: { ...whereUnit, createdAt: { gte: prevMonthStart, lt: monthStart } } }),
      prisma.npsSurvey.findFirst({ where: whereUnit, orderBy: [{ year: "desc" }, { month: "desc" }], include: { responses: true } }),
      prisma.installment.findMany({ where: { ...whereUnit, kind: "Receber", remainingValue: { gt: 0 }, dueDate: { lt: todayStart }, status: { notIn: ["Pago", "Cancelado"] } }, select: { remainingValue: true } }),
      prisma.client.findMany({ where: whereUnit, select: { birthDate: true } }),
      prisma.stockProduct.findMany({ where: whereUnit, select: { quantity: true, minStock: true } }),
      prisma.lead.count({ where: { ...whereUnit, status: "Novo" } }),
      prisma.lead.count({ where: { ...whereUnit, nextActionAt: { lt: tomorrowStart }, status: { notIn: ["Convertido", "Perdido"] } } }),
    ]);
    overdueCount = overdueInst.length;
    overdueReceivable = overdueInst.reduce((acc, i) => acc + Number(i.remainingValue), 0);
    const thisMonth = now.getMonth() + 1;
    birthdaysMonth = birthdayClients.filter((c) => c.birthDate && c.birthDate.getUTCMonth() + 1 === thisMonth).length;
    birthdaysToday = birthdayClients.filter((c) => c.birthDate && c.birthDate.getUTCMonth() + 1 === thisMonth && c.birthDate.getUTCDate() === now.getDate()).length;
    lowStock = lowStockProducts.filter((p) => p.quantity <= p.minStock).length;
    leadsNew = newLeads;
    leadReturnsToday = returnLeads;

    todayCount = todayAppts.length;
    todayDone = todayAppts.filter((a) => a.status === "Atendido").length;
    revenue = Number(rev._sum.amount ?? 0);
    revenuePrev = Number(revPrev._sum.amount ?? 0);
    clientsCount = cCount;
    clientsNew = cNew;
    leadsMonth = lMonth;
    leadsPrev = lPrev;

    const byDay = new Map<string, number>();
    for (const a of weekAppts) byDay.set(a.date.toISOString().slice(0, 10), (byDay.get(a.date.toISOString().slice(0, 10)) ?? 0) + 1);
    chart7 = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekStart, i);
      return { label: d.toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }).replace(".", ""), count: byDay.get(d.toISOString().slice(0, 10)) ?? 0 };
    });

    const byStatus = new Map<string, number>();
    for (const a of monthAppts) byStatus.set(a.status, (byStatus.get(a.status) ?? 0) + 1);
    donut = [...byStatus.entries()].map(([status, count]) => ({ status, count })).sort((a, b) => b.count - a.count);

    upcoming = upcomingRaw.map((a) => ({
      id: a.id,
      date: a.date.toISOString().slice(0, 10),
      time: a.time,
      status: a.status,
      procedureName: a.procedureName,
      clientName: a.client?.name ?? "Sem cliente",
      professionalName: a.professional?.name ?? "—",
    }));

    if (npsRow) {
      // NPS calculado das respostas reais da campanha, não do contador gravado.
      const responses = npsRow.responses;
      const promoters = responses.filter((r) => r.score >= 9).length;
      const detractors = responses.filter((r) => r.score <= 6).length;
      const score = responses.length ? Math.round(((promoters - detractors) / responses.length) * 100) : npsRow.nps;
      nps = { score, opinions: responses.length || npsRow.opinions, campaign: npsRow.campaign, month: npsRow.month, year: npsRow.year };
    }
  } catch { /* sem banco: dashboard mostra zeros e estados vazios */ }

  const dateLine = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  const dateLineCap = dateLine.charAt(0).toUpperCase() + dateLine.slice(1);
  const revVar = variation(revenue, revenuePrev);
  const leadsVar = variation(leadsMonth, leadsPrev);
  const maxChart = Math.max(1, ...chart7.map((d) => d.count));
  const donutTotal = donut.reduce((s, d) => s + d.count, 0);
  const CIRC = 2 * Math.PI * 42;
  let donutOffset = 0;

  function kpi(icon: React.ReactNode, label: string, value: string, sub: string, varInfo?: { label: string; up: boolean | null }, href?: string) {
    const inner = (
      <div className="card card-hover p-4 sm:p-5 h-full">
        <div className="flex items-center justify-between">
          <span className="kpi-label">{label}</span>
          <span className="icon-tile w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">{icon}</span>
        </div>
        <div className="kpi-value mt-2">{value}</div>
        <div className="flex items-center gap-2 mt-1">
          {varInfo && varInfo.up !== null && (
            <span className={`pill ${varInfo.up ? "pill-success" : "pill-danger"}`}>
              {varInfo.up ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}
              {varInfo.label}
            </span>
          )}
          <span className="kpi-sub">{sub}</span>
        </div>
      </div>
    );
    return href ? <Link href={href} className="block">{inner}</Link> : inner;
  }

  const quickActions = [
    { href: "/oraldents/clientes?novo=1", icon: <UserPlus size={20} />, label: "Novo cliente", desc: "Cadastrar cliente" },
    { href: "/oraldents/agenda?novo=1", icon: <CalendarPlus size={20} />, label: "Novo agendamento", desc: "Marcar consulta" },
    { href: "/oraldents/financeiro?sub=Conta%20Corrente%20Clinica", icon: <Receipt size={20} />, label: "Novo recebimento", desc: "Conta corrente da clínica" },
    { href: "/oraldents/captacao?novo=1", icon: <Target size={20} />, label: "Novo lead", desc: "Captação comercial" },
  ];

  return (
    <div className="space-y-6">

      <div>
        <h1 className="page-title">Olá, {userName}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{dateLineCap} · {unit?.name ?? "OralDents - Arcos"}</p>
      </div>

      <div className="stagger grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {kpi(<CalendarDays size={20} />, "Atendimentos hoje", String(todayCount), todayDone > 0 ? `${todayDone} concluído${todayDone === 1 ? "" : "s"}` : "nenhum concluído ainda", undefined, "/oraldents/agenda")}
        {kpi(<Wallet size={20} />, "Receita paga no mês", brl(revenue), "recebimentos pagos", revVar, "/oraldents/financeiro?sub=Boletos")}
        {kpi(<Users size={20} />, "Clientes cadastrados", String(clientsCount), clientsNew > 0 ? `+${clientsNew} neste mês` : "nenhum cliente novo no mês", undefined, "/oraldents/clientes")}
        {kpi(<UserPlus size={20} />, "Leads no mês", String(leadsMonth), `${leadsNew} novo${leadsNew === 1 ? "" : "s"} sem ação`, leadsVar, "/oraldents/crm?sub=Dashboard")}
      </div>

      <div className="stagger grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {kpi(<Receipt size={20} />, "A receber vencido", brl(overdueReceivable), overdueCount > 0 ? `${overdueCount} parcela${overdueCount === 1 ? "" : "s"} vencida${overdueCount === 1 ? "" : "s"}` : "nenhuma parcela vencida", undefined, "/oraldents/relatorios?aba=Financeiro&sub=Cobran%C3%A7as%20Vencidas")}
        {kpi(<Users size={20} />, "Aniversariantes do mês", String(birthdaysMonth), birthdaysToday > 0 ? `${birthdaysToday} faz${birthdaysToday === 1 ? "" : "em"} aniversário hoje` : "nenhum aniversário hoje", undefined, "/oraldents/relatorios?aba=Or%C3%A7%2FTratamentos&sub=Anivers%C3%A1rio%20Clientes")}
        {kpi(<Target size={20} />, "Estoque abaixo do mínimo", String(lowStock), lowStock > 0 ? "produto(s) para repor" : "estoque dentro do mínimo", undefined, "/oraldents/estoque?sub=Cadastro%20Produto")}
        {kpi(<CalendarPlus size={20} />, "Retornos de lead hoje", String(leadReturnsToday), leadReturnsToday > 0 ? "inclui atrasados" : "nenhum retorno pendente", undefined, "/oraldents/crm?sub=Dashboard")}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="card p-5 xl:col-span-2">
          <h2 className="card-title">Atendimentos — últimos 7 dias</h2>
          {chart7.every((d) => d.count === 0) ? (
            <p className="empty-state">Sem atendimentos registrados nos últimos 7 dias.</p>
          ) : (
            <div className="flex items-end gap-3 h-44 mt-6">
              {chart7.map((d) => (
                <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0">
                  <span className="text-xs font-medium text-slate-700">{d.count}</span>
                  <div className="w-full max-w-[44px] rounded-t-lg bg-blue-600 animate-grow-bar" style={{ height: `${Math.max(d.count > 0 ? 6 : 0, (d.count / maxChart) * 100)}%` }} />
                  <span className="text-xs text-slate-500 capitalize">{d.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="card-title">Atendimentos por status</h2>
          <p className="text-xs text-slate-500">Últimos 30 dias</p>
          {donutTotal === 0 ? (
            <p className="empty-state">Sem atendimentos no período.</p>
          ) : (
            <div className="flex items-center gap-5 mt-4">
              <svg width="110" height="110" viewBox="0 0 110 110" className="shrink-0 -rotate-90" role="img" aria-label="Distribuição de atendimentos por status">
                <circle cx="55" cy="55" r="42" fill="none" stroke="#EEF2F7" strokeWidth="16" />
                {donut.map((d) => {
                  const len = (d.count / donutTotal) * CIRC;
                  const el = (
                    <circle key={d.status} cx="55" cy="55" r="42" fill="none" stroke={statusStyle(d.status).border} strokeWidth="16" strokeDasharray={`${len} ${CIRC - len}`} strokeDashoffset={-donutOffset} />
                  );
                  donutOffset += len;
                  return el;
                })}
                <text x="55" y="52" textAnchor="middle" fontSize="18" fontWeight="600" fill="#0F172A" transform="rotate(90 55 55)">{donutTotal}</text>
                <text x="55" y="67" textAnchor="middle" fontSize="8" fill="#64748B" transform="rotate(90 55 55)">atendimentos</text>
              </svg>
              <ul className="space-y-1.5 min-w-0">
                {donut.map((d) => (
                  <li key={d.status} className="flex items-center gap-2 text-sm">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: statusStyle(d.status).border }} aria-hidden="true" />
                    <span className="text-slate-600 truncate">{d.status}</span>
                    <span className="ml-auto font-medium text-slate-900 pl-2">{d.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="card-title">Próximos atendimentos</h2>
            <Link href="/oraldents/agenda" className="text-sm text-blue-600 hover:text-blue-700 font-medium">Ver agenda →</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="empty-state">Nenhum atendimento agendado a partir de hoje.</p>
          ) : (
            <ul className="divide-y divide-slate-100 mt-2">
              {upcoming.map((a) => (
                <li key={a.id} className="flex items-center gap-4 py-3">
                  <span className="w-14 text-center shrink-0">
                    <span className="block text-sm font-semibold text-slate-900">{fmtTime24(a.time)}</span>
                    <span className="block text-micro text-slate-500">{a.date.split("-").reverse().join("/")}</span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-slate-900 truncate">{a.clientName}</span>
                    <span className="block text-xs text-slate-500 truncate">{a.procedureName ?? "Consulta"} · {a.professionalName}</span>
                  </span>
                  <span className={`pill shrink-0 ${statusStyle(a.status).pill}`}>{statusStyle(a.status).label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="card-title mb-3">Ações rápidas</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {quickActions.map((a) => (
                <Link key={a.href} href={a.href} className="card card-hover flex flex-col items-start gap-2 p-3">
                  <span className="icon-tile w-10 h-10" aria-hidden="true">{a.icon}</span>
                  <span className="text-sm font-medium text-slate-800 leading-tight">{a.label}</span>
                  <span className="text-xs text-slate-500 leading-tight">{a.desc}</span>
                </Link>
              ))}
            </div>
          </div>

          {nps && (
            <div className="card p-5">
              <div className="flex items-center gap-2">
                <span className="text-blue-600" aria-hidden="true"><Star size={18} /></span>
                <h2 className="card-title">NPS — {nps.campaign}</h2>
              </div>
              <div className="flex items-end gap-3 mt-3">
                <span className={`kpi-value ${nps.score >= 50 ? "!text-emerald-600" : nps.score >= 0 ? "!text-amber-600" : "!text-red-600"}`}>{nps.score}</span>
                <span className="text-sm text-slate-500 pb-1">{nps.opinions} opiniões · {String(nps.month).padStart(2, "0")}/{nps.year}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div>
        <h2 className="card-title mb-3">Módulos</h2>
        <DashboardModules favs={favs} userId={user?.id ?? null} />
        <p className="text-xs text-slate-500 mt-2">Clique na estrela de um módulo para fixá-lo em Favoritos no menu lateral.</p>
      </div>
    </div>
  );
}
