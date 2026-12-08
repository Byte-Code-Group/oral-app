import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCurrentUnit } from "@/lib/auth";
import WelcomeModal from "@/components/WelcomeModal";
import DashboardModules from "./DashboardModules";
import {
  CalendarDays, CalendarPlus, Receipt, Star, Target, TrendingDown, TrendingUp,
  UserPlus, Users, Wallet,
} from "lucide-react";

export const dynamic = "force-dynamic";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }

type Upcoming = { id: string; date: string; time: string; status: string; procedureName: string | null; clientName: string; professionalName: string };

const STATUS_COLORS: Record<string, string> = {
  Agendado: "#2563EB",
  Confirmado: "#059669",
  Atendido: "#0284C7",
  Cancelado: "#94A3B8",
  Falta: "#D97706",
};
const STATUS_PILL: Record<string, string> = {
  Agendado: "bg-blue-50 text-blue-700",
  Confirmado: "bg-emerald-50 text-emerald-700",
  Atendido: "bg-sky-50 text-sky-700",
  Cancelado: "bg-slate-100 text-slate-500",
  Falta: "bg-amber-50 text-amber-700",
};

function variation(cur: number, prev: number): { label: string; up: boolean | null } {
  if (prev === 0) return cur > 0 ? { label: "novo", up: true } : { label: "—", up: null };
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { label: `${pct > 0 ? "+" : ""}${pct}%`, up: pct >= 0 };
}

export default async function InicioPage() {
  const user = await getCurrentUser();
  const unit = await getCurrentUnit();
  const userName = user?.displayName ?? "Gestao";
  const unitId = unit?.id ?? null;

  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrowStart = addDays(todayStart, 1);
  const monthStart = startOfMonth(now);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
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

  try {
    if (user) favs = (await prisma.favoriteModule.findMany({ where: { userId: user.id } })).map((f) => f.module);

    const whereUnit = unitId ? { unitId } : {};
    const [todayAppts, monthAppts, weekAppts, upcomingRaw, rev, revPrev, cCount, cNew, lMonth, lPrev, npsRow] = await Promise.all([
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: todayStart, lt: tomorrowStart } } }),
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: monthAgo, lt: tomorrowStart } }, select: { status: true } }),
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: weekStart, lt: tomorrowStart } }, select: { date: true } }),
      prisma.appointment.findMany({ where: { ...whereUnit, date: { gte: todayStart } }, include: { client: true, professional: true }, orderBy: [{ date: "asc" }, { time: "asc" }], take: 6 }),
      prisma.financialTransaction.aggregate({ _sum: { amount: true }, where: { ...whereUnit, kind: "Receita", status: "Pago", paidDate: { gte: monthStart, lt: nextMonthStart } } }),
      prisma.financialTransaction.aggregate({ _sum: { amount: true }, where: { ...whereUnit, kind: "Receita", status: "Pago", paidDate: { gte: prevMonthStart, lt: monthStart } } }),
      prisma.client.count({ where: whereUnit }),
      prisma.client.count({ where: { ...whereUnit, createdAt: { gte: monthStart } } }),
      prisma.lead.count({ where: { ...whereUnit, createdAt: { gte: monthStart } } }),
      prisma.lead.count({ where: { ...whereUnit, createdAt: { gte: prevMonthStart, lt: monthStart } } }),
      prisma.npsSurvey.findFirst({ where: whereUnit, orderBy: [{ year: "desc" }, { month: "desc" }] }),
    ]);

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
      return { label: d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""), count: byDay.get(d.toISOString().slice(0, 10)) ?? 0 };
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

    if (npsRow) nps = { score: npsRow.nps, opinions: npsRow.opinions, campaign: npsRow.campaign, month: npsRow.month, year: npsRow.year };
  } catch { /* sem banco: dashboard mostra zeros e estados vazios */ }

  const dateLine = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  const dateLineCap = dateLine.charAt(0).toUpperCase() + dateLine.slice(1);
  const revVar = variation(revenue, revenuePrev);
  const leadsVar = variation(leadsMonth, leadsPrev);
  const maxChart = Math.max(1, ...chart7.map((d) => d.count));
  const donutTotal = donut.reduce((s, d) => s + d.count, 0);
  const CIRC = 2 * Math.PI * 42;
  let donutOffset = 0;

  function kpi(icon: React.ReactNode, label: string, value: string, sub: string, varInfo?: { label: string; up: boolean | null }) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-500">{label}</span>
          <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center" aria-hidden="true">{icon}</span>
        </div>
        <div className="text-[28px] leading-tight font-semibold text-slate-900 mt-2">{value}</div>
        <div className="flex items-center gap-2 mt-1">
          {varInfo && varInfo.up !== null && (
            <span className={`inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded-full ${varInfo.up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
              {varInfo.up ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}
              {varInfo.label}
            </span>
          )}
          <span className="text-xs text-slate-500">{sub}</span>
        </div>
      </div>
    );
  }

  const quickActions = [
    { href: "/oraldents/clientes", icon: <UserPlus size={20} />, label: "Novo cliente", desc: "Cadastrar cliente" },
    { href: "/oraldents/agenda", icon: <CalendarPlus size={20} />, label: "Novo agendamento", desc: "Marcar consulta" },
    { href: "/oraldents/financeiro/dashboard", icon: <Receipt size={20} />, label: "Novo recebimento", desc: "Boletos e caixa" },
    { href: "/oraldents/captacao", icon: <Target size={20} />, label: "Novo lead", desc: "Captação comercial" },
  ];

  return (
    <div className="space-y-6">
      <WelcomeModal />

      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Olá, {userName}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{dateLineCap} · {unit?.name ?? "OralDents - Arcos"}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpi(<CalendarDays size={20} />, "Atendimentos hoje", String(todayCount), todayDone > 0 ? `${todayDone} concluído${todayDone === 1 ? "" : "s"}` : "nenhum concluído ainda")}
        {kpi(<Wallet size={20} />, "Receita do mês", brl(revenue), "recebimentos pagos", revVar)}
        {kpi(<Users size={20} />, "Clientes ativos", String(clientsCount), clientsNew > 0 ? `+${clientsNew} neste mês` : "nenhum cliente novo no mês")}
        {kpi(<UserPlus size={20} />, "Novos leads", String(leadsMonth), "neste mês", leadsVar)}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 xl:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Atendimentos — últimos 7 dias</h2>
          {chart7.every((d) => d.count === 0) ? (
            <p className="text-sm text-slate-500 mt-6">Sem atendimentos registrados nos últimos 7 dias.</p>
          ) : (
            <div className="flex items-end gap-3 h-44 mt-6">
              {chart7.map((d) => (
                <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0">
                  <span className="text-xs font-medium text-slate-700">{d.count}</span>
                  <div className="w-full max-w-[44px] rounded-t-lg bg-blue-600" style={{ height: `${Math.max(d.count > 0 ? 6 : 0, (d.count / maxChart) * 100)}%` }} />
                  <span className="text-xs text-slate-500 capitalize">{d.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h2 className="text-base font-semibold text-slate-900">Atendimentos por status</h2>
          <p className="text-xs text-slate-500">Últimos 30 dias</p>
          {donutTotal === 0 ? (
            <p className="text-sm text-slate-500 mt-6">Sem atendimentos no período.</p>
          ) : (
            <div className="flex items-center gap-5 mt-4">
              <svg width="110" height="110" viewBox="0 0 110 110" className="shrink-0 -rotate-90" role="img" aria-label="Distribuição de atendimentos por status">
                <circle cx="55" cy="55" r="42" fill="none" stroke="#E2E8F0" strokeWidth="16" />
                {donut.map((d) => {
                  const len = (d.count / donutTotal) * CIRC;
                  const el = (
                    <circle key={d.status} cx="55" cy="55" r="42" fill="none" stroke={STATUS_COLORS[d.status] ?? "#CBD5E1"} strokeWidth="16" strokeDasharray={`${len} ${CIRC - len}`} strokeDashoffset={-donutOffset} />
                  );
                  donutOffset += len;
                  return el;
                })}
                <text x="55" y="52" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0F172A" transform="rotate(90 55 55)">{donutTotal}</text>
                <text x="55" y="68" textAnchor="middle" fontSize="10" fill="#64748B" transform="rotate(90 55 55)">atendimentos</text>
              </svg>
              <ul className="space-y-1.5 min-w-0">
                {donut.map((d) => (
                  <li key={d.status} className="flex items-center gap-2 text-sm">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: STATUS_COLORS[d.status] ?? "#CBD5E1" }} aria-hidden="true" />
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
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Próximos atendimentos</h2>
            <Link href="/oraldents/agenda" className="text-sm text-blue-600 hover:text-blue-700 font-medium">Ver agenda →</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500 mt-4">Nenhum atendimento agendado a partir de hoje.</p>
          ) : (
            <ul className="divide-y divide-slate-100 mt-2">
              {upcoming.map((a) => (
                <li key={a.id} className="flex items-center gap-4 py-3">
                  <span className="w-14 text-center shrink-0">
                    <span className="block text-sm font-semibold text-slate-900">{a.time}</span>
                    <span className="block text-[11px] text-slate-500">{a.date.slice(5).split("-").reverse().join("/")}</span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-slate-900 truncate">{a.clientName}</span>
                    <span className="block text-xs text-slate-500 truncate">{a.procedureName ?? "Consulta"} · {a.professionalName}</span>
                  </span>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${STATUS_PILL[a.status] ?? "bg-slate-100 text-slate-600"}`}>{a.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-3">Ações rápidas</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {quickActions.map((a) => (
                <Link key={a.href} href={a.href} className="flex flex-col items-start gap-1.5 rounded-xl border border-slate-200 p-3 hover:bg-blue-50 hover:border-blue-200 transition-colors">
                  <span className="text-blue-600" aria-hidden="true">{a.icon}</span>
                  <span className="text-sm font-medium text-slate-800 leading-tight">{a.label}</span>
                  <span className="text-[11px] text-slate-500 leading-tight">{a.desc}</span>
                </Link>
              ))}
            </div>
          </div>

          {nps && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <div className="flex items-center gap-2">
                <span className="text-blue-600" aria-hidden="true"><Star size={18} /></span>
                <h2 className="text-base font-semibold text-slate-900">NPS — {nps.campaign}</h2>
              </div>
              <div className="flex items-end gap-3 mt-3">
                <span className={`text-4xl font-bold ${nps.score >= 50 ? "text-emerald-600" : nps.score >= 0 ? "text-amber-600" : "text-red-600"}`}>{nps.score}</span>
                <span className="text-sm text-slate-500 pb-1">{nps.opinions} opiniões · {String(nps.month).padStart(2, "0")}/{nps.year}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold text-slate-900 mb-3">Módulos</h2>
        <DashboardModules favs={favs} userId={user?.id ?? null} />
        <p className="text-xs text-slate-500 mt-2">Clique na estrela de um módulo para fixá-lo em Favoritos no menu lateral.</p>
      </div>
    </div>
  );
}
