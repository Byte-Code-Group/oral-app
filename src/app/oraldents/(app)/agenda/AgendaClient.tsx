"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, DoorOpen,
  MessageCircle, Plus, RefreshCw, SlidersHorizontal, ThumbsUp, UserX, X,
} from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import Drawer from "@/components/Drawer";

type Prof = { id: string; name: string; cro: string | null; chair: string | null; specialty: string | null };
type Appt = {
  id: string; date: string; time: string; durationMin: number; status: string;
  procedureName: string | null; notes: string | null; createdAt: string;
  client: { name: string; phone: string | null } | null; professional: { name: string } | null;
};

const DAY_START = 8 * 60;
const DAY_END = 20 * 60;

/** Paleta profissional por status: fundo suave + borda lateral forte. */
const STATUS_STYLE: Record<string, { bg: string; border: string; pill: string; label: string }> = {
  Agendado: { bg: "#EFF6FF", border: "#2563EB", pill: "bg-blue-100 text-blue-700", label: "Agendado" },
  Confirmado: { bg: "#ECFDF5", border: "#059669", pill: "bg-emerald-100 text-emerald-700", label: "Confirmado" },
  Atendido: { bg: "#F0F9FF", border: "#0284C7", pill: "bg-sky-100 text-sky-700", label: "Atendido" },
  Chegou: { bg: "#FFFBEB", border: "#D97706", pill: "bg-amber-100 text-amber-700", label: "Chegou" },
  Falta: { bg: "#FEF2F2", border: "#DC2626", pill: "bg-red-100 text-red-700", label: "Faltou" },
  Faltou: { bg: "#FEF2F2", border: "#DC2626", pill: "bg-red-100 text-red-700", label: "Faltou" },
  Remarcado: { bg: "#F1F5F9", border: "#64748B", pill: "bg-slate-200 text-slate-700", label: "Remarcado" },
  "Atendido/Não Confirmado": { bg: "#F0F9FF", border: "#7DD3FC", pill: "bg-sky-50 text-sky-600", label: "Atendido/Não Confirmado" },
  Bloqueio: { bg: "#F8FAFC", border: "#334155", pill: "bg-slate-700 text-white", label: "Bloqueio" },
  "Em Atendimento": { bg: "#F5F3FF", border: "#7C3AED", pill: "bg-violet-100 text-violet-700", label: "Em Atendimento" },
  Retorno: { bg: "#F0FDF9", border: "#0D9488", pill: "bg-teal-100 text-teal-700", label: "Retorno" },
  Avaliação: { bg: "#FFF7ED", border: "#EA580C", pill: "bg-orange-100 text-orange-700", label: "Avaliação" },
  "Manutenção Ortodôntica": { bg: "#FDF2F8", border: "#DB2777", pill: "bg-pink-100 text-pink-700", label: "Manutenção Ortodôntica" },
  "Sala de Espera": { bg: "#FEFCE8", border: "#CA8A04", pill: "bg-yellow-100 text-yellow-700", label: "Sala de Espera" },
};
const PROCEDURES = ["Avaliação Clínica", "Limpeza e Profilaxia", "Restauração", "Manutenção Ortodôntica", "Implante Dentário", "Prótese Total", "Radiografia Panorâmica"];
// Os 12 status da agenda, como no sistema de referência.
const STATUSES = ["Agendado", "Confirmado", "Sala de Espera", "Em Atendimento", "Atendido", "Atendido/Não Confirmado", "Falta", "Remarcado", "Retorno", "Avaliação", "Manutenção Ortodôntica", "Bloqueio"];

function toMin(t: string) { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); }
function toTime(min: number) { return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`; }
function fmtDateLong(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function shiftDay(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

export default function AgendaClient({ professionals, appointments, clients, specialties, unitName, userName }: {
  professionals: Prof[]; appointments: Appt[]; clients: { id: string; name: string }[]; specialties: string[]; unitName: string; userName: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [appts, setAppts] = useState<Appt[]>(appointments);
  const [date, setDate] = useState(todayIso());
  const [profFilter, setProfFilter] = useState("Todos");
  const [specFilter, setSpecFilter] = useState("Todas");
  const [interval, setInterval] = useState(15);
  const [showFilters, setShowFilters] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [selected, setSelected] = useState<Appt | null>(null);
  const [slot, setSlot] = useState<{ profId: string; time: string; editing?: Appt } | null>(null);
  const [formClient, setFormClient] = useState("");
  const [formStatus, setFormStatus] = useState("Agendado");
  const [formNotes, setFormNotes] = useState("");
  const [formProcedure, setFormProcedure] = useState(PROCEDURES[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice((n) => (n === msg ? null : n)), 3500);
  }

  // Quando o servidor devolve dados novos (router.refresh), sincroniza a lista local.
  useEffect(() => { setAppts(appointments); }, [appointments]);

  // Ação rápida do dashboard: /oraldents/agenda?novo=1 já abre o novo agendamento.
  useEffect(() => {
    if (searchParams.get("novo") === "1" && professionals.length > 0) {
      setSlot({ profId: professionals[0].id, time: "08:00" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const today = todayIso();
  const isToday = date === today;
  const dayAppts = useMemo(() => appts.filter((a) => a.date === date), [appts, date]);
  const visibleProfs = useMemo(() => {
    let list = professionals;
    if (profFilter !== "Todos") list = list.filter((p) => p.id === profFilter);
    if (specFilter !== "Todas") list = list.filter((p) => (p.specialty ?? "Clínica Geral") === specFilter);
    return list;
  }, [professionals, profFilter, specFilter]);

  const ROW_H = interval === 30 ? 52 : 32; // px por intervalo
  const totalMin = DAY_END - DAY_START;
  const pos = (min: number) => ((min - DAY_START) / interval) * ROW_H;

  async function changeStatus(id: string, s: string) {
    const prev = appts.find((a) => a.id === id)?.status;
    setError(null);
    setAppts((xs) => xs.map((a) => (a.id === id ? { ...a, status: s } : a)));
    setSelected((cur) => (cur && cur.id === id ? { ...cur, status: s } : cur));
    try {
      const r = await fetch(`/api/crud/appointments?id=${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: s }) });
      if (!r.ok) throw new Error("status");
    } catch {
      // Não finge que mudou: volta ao status anterior e avisa.
      if (prev) {
        setAppts((xs) => xs.map((a) => (a.id === id ? { ...a, status: prev } : a)));
        setSelected((cur) => (cur && cur.id === id ? { ...cur, status: prev } : cur));
      }
      setError("Não foi possível mudar o status do agendamento. Tente novamente.");
      return;
    }
    flash(`Status alterado para ${s}.`);
    router.refresh();
  }

  function openCreate(profId: string, time: string) {
    setFormClient(clients[0]?.id ?? "");
    setFormStatus("Agendado");
    setFormNotes("");
    setFormProcedure(PROCEDURES[0]);
    setSlot({ profId, time });
  }
  function openEdit(a: Appt) {
    const prof = professionals.find((p) => p.name === a.professional?.name);
    setFormClient(clients.find((c) => c.name === a.client?.name)?.id ?? clients[0]?.id ?? "");
    setFormStatus(a.status);
    setFormNotes(a.notes ?? "");
    setFormProcedure(a.procedureName ?? PROCEDURES[0]);
    setSlot({ profId: prof?.id ?? "", time: a.time, editing: a });
  }

  async function saveSlot() {
    if (!slot || saving) return;
    setSaving(true);
    const body = {
      date: `${date}T00:00:00.000Z`, time: slot.time,
      clientId: formClient, professionalId: slot.profId || undefined,
      specialty: specFilter === "Todas" ? "Clínica Geral" : specFilter,
      procedureName: formProcedure, durationMin: 30, status: formStatus, notes: formNotes,
    };
    setError(null);
    try {
      if (slot.editing) {
        const r = await fetch(`/api/crud/appointments?id=${slot.editing.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error("edit");
        setAppts((xs) => xs.map((a) => (a.id === slot.editing!.id ? { ...a, time: slot.time, status: formStatus, notes: formNotes, procedureName: formProcedure } : a)));
        setSelected((cur) => (cur && cur.id === slot.editing!.id ? { ...cur, time: slot.time, status: formStatus, notes: formNotes, procedureName: formProcedure } : cur));
      } else {
        const r = await fetch("/api/crud/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error("create");
        const j = await r.json().catch(() => null);
        const created: Appt | null = j?.row ?? j ?? null;
        if (created && created.id) setAppts((xs) => [...xs, created]);
      }
    } catch {
      // Mantém o painel aberto com os dados: nada foi salvo.
      setError("Não foi possível salvar o agendamento. Confira os dados e tente novamente.");
      setSaving(false);
      return;
    }
    setSaving(false);
    flash(slot.editing ? "Agendamento atualizado." : "Agendamento criado.");
    setSlot(null);
    router.refresh();
  }

  const calDays = useMemo(() => {
    const [y, m] = date.split("-").map(Number);
    const first = new Date(y, m - 1, 1).getDay();
    const last = new Date(y, m, 0).getDate();
    const days: (number | null)[] = Array(first).fill(null);
    for (let d = 1; d <= last; d++) days.push(d);
    return days;
  }, [date]);
  const calLabel = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const dayTotal = dayAppts.length;
  const dayDone = dayAppts.filter((a) => a.status === "Atendido").length;
  const dayMissing = dayAppts.filter((a) => a.status === "Falta" || a.status === "Faltou").length;

  function renderColumn(p: Prof) {
    const list = dayAppts.filter((a) => a.professional?.name === p.name).sort((a, b) => toMin(a.time) - toMin(b.time));
    const ranges: { start: number; end: number }[] = [];
    let cursor = DAY_START;
    for (const a of list) {
      const s = toMin(a.time), e = s + (a.durationMin || 30);
      if (s > cursor) ranges.push({ start: cursor, end: s });
      cursor = Math.max(cursor, e);
    }
    if (cursor < DAY_END) ranges.push({ start: cursor, end: DAY_END });
    return (
      <section key={p.id} className="card overflow-hidden flex flex-col animate-fade-up">
        <header className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <span className="icon-tile-solid w-10 h-10 shrink-0 text-base">{p.name.replace(/^(Dra?\.?|Dr\.?)\s*/i, "").charAt(0).toUpperCase()}</span>
          <div className="flex-1 min-w-0">
            <div className="text-slate-900 font-semibold truncate" style={{ fontSize: 15 }}>{p.name}</div>
            <div className="text-slate-500 text-xs truncate">{p.chair ?? "Consultório"} · CRO {p.cro ?? "—"}</div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-full px-2.5 py-1 shrink-0">
            <CalendarDays size={13} aria-hidden="true" /> {list.length}
          </span>
        </header>
        <div className="relative overflow-y-auto" style={{ height: 620 }}>
          <div className="relative" style={{ height: pos(DAY_END) + 8 }}>
            {Array.from({ length: 13 }, (_, i) => {
              const h = 8 + i;
              const hourAppts = list.filter((a) => toMin(a.time) >= h * 60 && toMin(a.time) < (h + 1) * 60);
              const faltas = hourAppts.filter((a) => a.status === "Falta" || a.status === "Faltou").length;
              return (
                <div key={h} className="absolute left-0 right-0 border-t border-slate-100" style={{ top: pos(h * 60), height: pos((h + 1) * 60) - pos(h * 60) }}>
                  <div className="w-[64px] shrink-0 pl-3 pt-1.5 text-slate-400 text-xs font-medium">
                    {String(h).padStart(2, "0")}:00
                    {faltas > 0 && <span className="mt-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold" title={`${faltas} falta(s)`}>{faltas}</span>}
                  </div>
                </div>
              );
            })}
            {ranges.map((r, i) => (
              <button key={`e-${i}`} onClick={() => openCreate(p.id, toTime(r.start))} title={`Horário livre às ${toTime(r.start)} — clicar para agendar`}
                className="absolute left-[64px] right-2 rounded-xl border border-dashed border-slate-200 hover:border-blue-300 hover:bg-blue-50/70 text-left px-3 flex items-center gap-1.5 text-slate-400 hover:text-blue-600 transition-colors"
                style={{ top: pos(r.start) + 2, height: Math.max(pos(r.end) - pos(r.start) - 4, 26) }}>
                <Plus size={14} aria-hidden="true" />
                <span className="text-xs">Livre · {toTime(r.start)}</span>
              </button>
            ))}
            {list.map((a) => {
              const s = toMin(a.time), e = s + (a.durationMin || 30);
              const st = STATUS_STYLE[a.status] ?? STATUS_STYLE.Agendado;
              const phone = a.client?.phone?.replace(/\D/g, "") ?? "";
              return (
                <button key={a.id} onClick={() => setSelected(a)} title={`${a.client?.name ?? "Cliente"} — ${a.time}`}
                  className="absolute left-[64px] right-2 rounded-xl px-3 py-2 text-left overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-px transition-all border border-black/5"
                  style={{ top: pos(s) + 1, height: Math.max(pos(e) - pos(s) - 2, 44), background: st.bg, borderLeft: `4px solid ${st.border}` }}>
                  <span className="flex items-center gap-2">
                    <span className="text-slate-900 font-semibold truncate text-[13px]">{a.time} · {a.client?.name ?? "Cliente"}</span>
                    <span className={`ml-auto shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${st.pill}`}>{st.label}</span>
                  </span>
                  <span className="block text-slate-600 truncate text-xs mt-0.5">{a.procedureName ?? "Clínica Geral"}{phone ? ` · ${phone}` : ""}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  const sel = selected;
  const selStyle = sel ? (STATUS_STYLE[sel.status] ?? STATUS_STYLE.Agendado) : null;
  const selPhone = sel?.client?.phone?.replace(/\D/g, "") ?? "";

  return (
    <div>
      <SectionHeader title="Agenda" icon={<ModuleIcon slug="agenda" size={20} />} subtitle={`${fmtDateLong(date)} · ${dayTotal} atendimento${dayTotal === 1 ? "" : "s"} · ${dayDone} concluído${dayDone === 1 ? "" : "s"}${dayMissing > 0 ? ` · ${dayMissing} falta${dayMissing === 1 ? "" : "s"}` : ""}`} />

      {error && !slot && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-3">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-3 py-2 mb-3">{notice}</p>}

      {/* Barra do dia */}
      <div className="card px-3 sm:px-4 py-3 flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <button className="btn-icon" onClick={() => setDate(shiftDay(date, -1))} aria-label="Dia anterior" title="Dia anterior"><ChevronLeft size={19} /></button>
          <button className={`h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors ${isToday ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`} onClick={() => setDate(todayIso())}>Hoje</button>
          <button className="btn-icon" onClick={() => setDate(shiftDay(date, 1))} aria-label="Próximo dia" title="Próximo dia"><ChevronRight size={19} /></button>
        </div>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Escolher data" className="input-box !w-auto h-9 !py-0 text-sm font-medium" />
        <span className="text-sm font-semibold text-slate-800 hidden sm:block">{fmtDateLong(date)}</span>
        <span className="flex-1" />
        <button className="btn-ghost !py-2 inline-flex items-center gap-1.5 text-[13px]" onClick={() => setShowLegend((v) => !v)} aria-expanded={showLegend}>
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" aria-hidden="true" /> Legenda
        </button>
        <button className="btn-ghost !py-2 inline-flex items-center gap-1.5 text-[13px]" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
          <SlidersHorizontal size={15} aria-hidden="true" /> Filtros
        </button>
        <button className="btn-icon border border-slate-200 bg-white" onClick={() => router.refresh()} aria-label="Atualizar agenda" title="Atualizar"><RefreshCw size={16} /></button>
      </div>

      {showLegend && (
        <div className="card mt-3 px-4 py-3 flex flex-wrap gap-x-4 gap-y-2 animate-fade-in">
          {Object.entries(STATUS_STYLE).filter(([k]) => k !== "Faltou").map(([k, v]) => (
            <span key={k} className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="w-3 h-3 rounded-sm inline-block border border-black/10" style={{ background: v.bg, borderLeft: `3px solid ${v.border}` }} aria-hidden="true" />{v.label}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-4 mt-4 items-start">
        <div className="flex-1 min-w-0">
          {visibleProfs.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-slate-700 font-medium">Nenhum profissional para os filtros selecionados.</p>
              <p className="text-sm text-slate-500 mt-1">Ajuste os filtros ao lado ou limpe a especialidade.</p>
            </div>
          ) : dayTotal === 0 ? (
            <div className="card p-10 text-center mb-4">
              <p className="text-slate-700 font-medium">Dia livre — nenhum agendamento em {fmtDateLong(date)}.</p>
              <p className="text-sm text-slate-500 mt-1">Toque em um horário livre na coluna do profissional para agendar.</p>
            </div>
          ) : null}
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
            {visibleProfs.map(renderColumn)}
          </div>
        </div>

        {showFilters && (
          <aside className="w-full lg:w-[290px] shrink-0 card p-4 lg:sticky lg:top-[84px] animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-slate-900 font-semibold flex items-center gap-2 text-[15px]"><SlidersHorizontal size={16} aria-hidden="true" /> Filtros</h2>
              <button onClick={() => setShowFilters(false)} aria-label="Fechar filtros" title="Fechar filtros" className="btn-icon !w-8 !h-8"><X size={17} /></button>
            </div>
            <div className="mt-4">
              <div className="text-center font-semibold text-slate-700 text-sm">{calLabel}</div>
              <div className="grid grid-cols-7 text-center text-xs text-slate-400 mt-2">
                {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <span key={i} className="py-1">{d}</span>)}
                {calDays.map((d, i) => (
                  <button key={i} disabled={d === null} onClick={() => d && setDate(`${date.slice(0, 8)}${String(d).padStart(2, "0")}`)}
                    className={`h-8 flex items-center justify-center text-[13px] rounded-full transition-colors ${d !== null && date.slice(0, 7) === today.slice(0, 7) && d === Number(today.slice(-2)) ? "bg-blue-600 text-white font-bold" : d === Number(date.slice(-2)) ? "bg-blue-50 text-blue-600 font-semibold" : "text-slate-700 hover:bg-slate-100"}`}>
                    {d ?? ""}
                  </button>
                ))}
              </div>
              <div className="text-right mt-1"><button onClick={() => setDate(todayIso())} className="text-blue-600 text-xs font-semibold">HOJE</button></div>
            </div>
            <div className="space-y-3 mt-4">
              <label className="block text-sm font-medium text-slate-700">Unidade
                <input className="input-box mt-1.5" value={unitName} disabled />
              </label>
              <label className="block text-sm font-medium text-slate-700">Profissional
                <select className="input-box mt-1.5" value={profFilter} onChange={(e) => setProfFilter(e.target.value)}>
                  <option value="Todos">Todos</option>
                  {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Especialidade
                <select className="input-box mt-1.5" value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
                  <option value="Todas">Todas</option>
                  {specialties.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Intervalo da grade
                <select className="input-box mt-1.5" value={interval} onChange={(e) => setInterval(Number(e.target.value))}>
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                </select>
              </label>
              <button className="btn-primary w-full inline-flex items-center justify-center gap-1.5" onClick={() => { const p = visibleProfs[0]; if (p) openCreate(p.id, "08:00"); }}>
                <CalendarPlus size={16} /> Novo agendamento
              </button>
            </div>
          </aside>
        )}
      </div>
      <VoltarButton />

      {/* Detalhes do agendamento — painel lateral */}
      {sel && selStyle && (
        <Drawer
          title={sel.client?.name ?? "Agendamento"}
          subtitle={`${fmtDateLong(sel.date)} · ${sel.time} – ${toTime(toMin(sel.time) + (sel.durationMin || 30))} · ${sel.durationMin} min`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${selStyle.pill}`}>{selStyle.label}</span>
              <span className="text-sm text-slate-600">{sel.procedureName ?? "Clínica Geral"}</span>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Profissional</dt><dd className="font-medium text-slate-900 text-right">{sel.professional?.name ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Telefone</dt><dd className="font-medium text-slate-900 text-right">{sel.client?.phone ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Observações</dt><dd className="font-medium text-slate-900 text-right">{sel.notes ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Agendado em</dt><dd className="font-medium text-slate-900 text-right">{new Date(sel.createdAt).toLocaleDateString("pt-BR")} às {new Date(sel.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · {userName}</dd></div>
            </dl>
            {selPhone && (
              <a href={`https://wa.me/55${selPhone}`} target="_blank" rel="noreferrer" className="btn-ghost w-full inline-flex items-center justify-center gap-2">
                <MessageCircle size={16} className="text-emerald-600" aria-hidden="true" /> Conversar no WhatsApp
              </a>
            )}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Atualizar status</h3>
              <div className="grid grid-cols-3 gap-2">
                <button disabled={sel.status === "Chegou" || sel.status === "Atendido" || sel.status === "Falta"} onClick={() => changeStatus(sel.id, "Chegou")} className="btn-ghost inline-flex items-center justify-center gap-1.5 disabled:opacity-40"><ThumbsUp size={15} /> Chegou</button>
                <button disabled={sel.status === "Atendido" || sel.status === "Falta"} onClick={() => changeStatus(sel.id, "Atendido")} className="btn-ghost inline-flex items-center justify-center gap-1.5 disabled:opacity-40"><DoorOpen size={15} /> Finalizar</button>
                <button disabled={sel.status === "Falta"} onClick={() => changeStatus(sel.id, "Falta")} className="btn-ghost inline-flex items-center justify-center gap-1.5 disabled:opacity-40"><UserX size={15} /> Faltou</button>
              </div>
            </div>
            <button className="btn-primary w-full" onClick={() => { setSelected(null); openEdit(sel); }}>Editar agendamento</button>
          </div>
        </Drawer>
      )}

      {/* Novo / editar agendamento — painel lateral */}
      {slot && (
        <Drawer
          title={slot.editing ? "Editar agendamento" : "Novo agendamento"}
          subtitle={`${fmtDateLong(date)} às ${slot.time}`}
          onClose={() => setSlot(null)}
          footer={
            <div className="flex gap-2">
              <button onClick={saveSlot} disabled={saving || !formClient} className="btn-primary flex-1 disabled:opacity-60">{saving ? "Salvando..." : "Salvar"}</button>
              <button onClick={() => setSlot(null)} className="btn-ghost">Cancelar</button>
            </div>
          }
        >
          <div className="space-y-4">
            {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</p>}
            <label className="block text-sm font-medium text-slate-700">Cliente
              <select className="input-box mt-1.5" value={formClient} onChange={(e) => setFormClient(e.target.value)}>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">Procedimento
              <select className="input-box mt-1.5" value={formProcedure} onChange={(e) => setFormProcedure(e.target.value)}>
                {PROCEDURES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">Status
              <select className="input-box mt-1.5" value={formStatus} onChange={(e) => setFormStatus(e.target.value)}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">Observações
              <input className="input-box mt-1.5" value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Ex.: MAN" />
            </label>
            <p className="text-xs text-slate-500">O agendamento aparece na grade assim que você salva, sem recarregar a página.</p>
          </div>
        </Drawer>
      )}
    </div>
  );
}
