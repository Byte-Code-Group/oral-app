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
import HScroll from "@/components/HScroll";
import { STATUS_STYLE } from "@/lib/statusStyles";
import { APPOINTMENT_STATUSES } from "@/lib/options";
import { toast } from "@/lib/toast";
import DateInput from "@/components/DateInput";
import TimeInput from "@/components/TimeInput";
import { fmtPhone, fmtTime24, normalizeTime24 } from "@/lib/masks";
import { SelectBusca } from "@/components/SelectBusca";

type Prof = { id: string; name: string; cro: string | null; chair: string | null; specialty: string | null };
type Appt = {
  id: string; date: string; time: string; durationMin: number; status: string;
  procedureName: string | null; specialty?: string | null; chairName?: string | null;
  notes: string | null; createdAt: string;
  clientId: string | null; professionalId?: string | null;
  client: { name: string; phone: string | null } | null; professional: { name: string } | null;
};

const DAY_START = 8 * 60;
const DAY_END = 20 * 60;

const PROCEDURES = ["Avaliação Clínica", "Limpeza e Profilaxia", "Restauração", "Manutenção Ortodôntica", "Implante Dentário", "Prótese Total", "Radiografia Panorâmica"];
// Os 12 status da agenda, como no sistema de referência.
const STATUSES = APPOINTMENT_STATUSES;

function toMin(t: string) { const [h, m] = (normalizeTime24(t) || t).split(":").map(Number); return h * 60 + (m || 0); }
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

export default function AgendaClient({ professionals, appointments, clients, specialties, chairs = [], procedures = [], unitName, userName }: {
  professionals: Prof[]; appointments: Appt[]; clients: { id: string; name: string; phone?: string | null }[];
  specialties: string[]; chairs?: string[]; procedures?: string[]; unitName: string; userName: string;
}) {
  // Procedimentos reais cadastrados; a lista fixa é só reserva sem cadastro.
  const procedureOptions = procedures.length ? procedures : PROCEDURES;
  const chairOptions = [...new Set([...chairs, ...professionals.map((p) => p.chair).filter(Boolean) as string[]])];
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
  const [slot, setSlot] = useState<{ profId: string; date: string; time: string; editing?: Appt } | null>(null);
  const [formClient, setFormClient] = useState("");
  const [formStatus, setFormStatus] = useState("Agendado");
  const [formNotes, setFormNotes] = useState("");
  const [formProcedure, setFormProcedure] = useState(PROCEDURES[0]);
  const [formProf, setFormProf] = useState("");
  const [formChair, setFormChair] = useState("");
  const [formDuration, setFormDuration] = useState(30);
  const [formSpecialty, setFormSpecialty] = useState("Clínica Geral");
  const [formEncaixe, setFormEncaixe] = useState(false);
  const [buscaCliente, setBuscaCliente] = useState("");
  const [saving, setSaving] = useState(false);
  // Quando o servidor devolve dados novos (router.refresh), sincroniza a lista local.
  useEffect(() => { setAppts(appointments); }, [appointments]);

  // Ação rápida do dashboard: /oraldents/agenda?novo=1 já abre o novo agendamento.
  useEffect(() => {
    if (searchParams.get("novo") === "1" && professionals.length > 0) {
      openCreate(professionals[0].id, "08:00");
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
      toast("Não foi possível mudar o status do agendamento. Tente novamente.", "err");
      return;
    }
    toast(`Status alterado para ${s}.`);
    router.refresh();
  }

  function openCreate(profId: string, time: string) {
    setFormClient(clients[0]?.id ?? "");
    setFormStatus("Agendado");
    setFormNotes("");
    setFormProcedure(procedureOptions[0] ?? "");
    setFormProf(profId);
    setFormChair(professionals.find((p) => p.id === profId)?.chair ?? chairOptions[0] ?? "");
    setFormDuration(30);
    setFormSpecialty(specFilter === "Todas" ? "Clínica Geral" : specFilter);
    setFormEncaixe(false);
    setSlot({ profId, date, time });
  }
  function openEdit(a: Appt) {
    setFormClient(a.clientId ?? "");
    setFormStatus(a.status);
    setFormNotes(a.notes ?? "");
    setFormProcedure(a.procedureName ?? "");
    setFormProf(a.professionalId ?? professionals.find((p) => p.name === a.professional?.name)?.id ?? "");
    setFormChair(a.chairName ?? "");
    setFormDuration(a.durationMin || 30);
    setFormSpecialty(a.specialty ?? "Clínica Geral");
    setFormEncaixe((a.notes ?? "").includes("[Encaixe]"));
    setSlot({ profId: "", date: a.date, time: fmtTime24(a.time), editing: a });
  }

  /** Conflito: mesmo prestador ou mesma cadeira, horários sobrepostos no dia. */
  function findConflict(): Appt | null {
    if (!slot) return null;
    const time = normalizeTime24(slot.time);
    if (!time || !slot.date) return null;
    const start = toMin(time), end = start + formDuration;
    const profName = professionals.find((p) => p.id === formProf)?.name;
    return appts.find((a) => {
      if (slot.editing && a.id === slot.editing.id) return false;
      if (a.date !== slot.date) return false;
      if (["Cancelado", "Falta", "Faltou"].includes(a.status)) return false;
      const sameProf = !!profName && a.professional?.name === profName;
      const sameChair = !!formChair && (a.chairName ?? "") === formChair;
      if (!sameProf && !sameChair) return false;
      const aStart = toMin(a.time), aEnd = aStart + (a.durationMin || 30);
      return start < aEnd && aStart < end;
    }) ?? null;
  }
  const conflict = slot ? findConflict() : null;

  async function saveSlot() {
    if (!slot || saving) return;
    const time = normalizeTime24(slot.time);
    if (!time) { toast("Informe um horário válido em 24h, como 08:00 ou 20:30.", "err"); return; }
    const min = toMin(time);
    // Fora da grade o agendamento salvaria mas não apareceria na tela.
    if (!slot.date || !(min >= DAY_START && min < DAY_END)) {
      toast(`Informe a data e um horário entre ${toTime(DAY_START)} e ${toTime(DAY_END - 1)}.`, "err");
      return;
    }
    const clash = findConflict();
    if (clash && !formEncaixe) {
      toast(`Conflito de horário: ${clash.client?.name ?? "outro cliente"} já está às ${fmtTime24(clash.time)} com ${clash.professional?.name ?? "o prestador"}${clash.chairName ? ` na ${clash.chairName}` : ""}. Marque Encaixe para agendar mesmo assim.`, "err");
      return;
    }
    setSaving(true);
    const notes = formEncaixe && !formNotes.includes("[Encaixe]") ? `[Encaixe] ${formNotes}`.trim() : formNotes;
    const changes = {
      time, clientId: formClient || null, procedureName: formProcedure, status: formStatus, notes,
      professionalId: formProf || null, chairName: formChair || null,
      durationMin: formDuration, specialty: formSpecialty,
    };
    const body = { ...changes, date: `${slot.date}T00:00:00.000Z` };
    try {
      if (slot.editing) {
        const r = await fetch(`/api/crud/appointments?id=${slot.editing.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error("edit");
        const cli = clients.find((c) => c.id === formClient);
        const prof = professionals.find((p) => p.id === formProf);
        setAppts((xs) => xs.map((a) => (a.id === slot.editing!.id ? {
          ...a, ...changes, date: slot.date,
          client: cli ? { name: cli.name, phone: cli.phone ?? null } : null,
          professional: prof ? { name: prof.name } : null,
        } : a)));
      } else {
        const r = await fetch("/api/crud/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error("create");
        const j = await r.json().catch(() => null);
        const created: Appt | null = j?.row ?? j ?? null;
        if (created && created.id) {
          const cli = clients.find((c) => c.id === formClient);
          const prof = professionals.find((p) => p.id === formProf);
          setAppts((xs) => [...xs, {
            ...created, date: slot.date,
            client: cli ? { name: cli.name, phone: cli.phone ?? null } : null,
            professional: prof ? { name: prof.name } : null,
          }]);
        }
      }
    } catch {
      // Mantém o painel aberto com os dados: nada foi salvo.
      toast("Não foi possível salvar o agendamento. Confira os dados e tente novamente.", "err");
      setSaving(false);
      return;
    }
    setSaving(false);
    toast(slot.editing ? "Agendamento atualizado." : "Agendamento criado.");
    setDate(slot.date);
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
          <span className="pill pill-info shrink-0">
            <CalendarDays size={14} aria-hidden="true" /> {list.length}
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
                    {faltas > 0 && <span className="mt-1 w-4 h-4 rounded-full bg-red-500 text-white text-micro flex items-center justify-center font-bold" title={`${faltas} falta(s)`}>{faltas}</span>}
                  </div>
                </div>
              );
            })}
            {ranges.map((r, i) => (
              <button key={`e-${i}`} title={`Horário livre a partir das ${toTime(r.start)} — clicar para agendar`}
                onClick={(e) => {
                  // Horário do ponto clicado; pelo teclado (detail 0), o início do intervalo livre.
                  const y = e.detail === 0 ? 0 : e.clientY - e.currentTarget.getBoundingClientRect().top;
                  openCreate(p.id, toTime(Math.min(r.start + Math.max(0, Math.floor(y / ROW_H)) * interval, r.end - 1)));
                }}
                className="absolute left-[64px] right-2 rounded-control border border-dashed border-slate-200 hover:border-blue-300 hover:bg-blue-50/70 text-left px-3 flex items-center gap-1.5 text-slate-400 hover:text-blue-600 transition-colors"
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
                <button key={a.id} onClick={() => setSelected(a)} title={`${a.client?.name ?? "Cliente"} — ${fmtTime24(a.time)}`}
                  className="absolute left-[64px] right-2 rounded-control px-3 py-2 text-left overflow-hidden shadow-card hover:shadow-lift hover:-translate-y-px transition-all border border-black/5"
                  style={{ top: pos(s) + 1, height: Math.max(pos(e) - pos(s) - 2, 44), background: st.bg, borderLeft: `4px solid ${st.border}` }}>
                  <span className="flex items-center gap-2">
                    <span className="text-slate-900 font-semibold truncate text-small">{fmtTime24(a.time)} · {a.client?.name ?? "Cliente"}</span>
                    <span className={`pill !text-micro !px-2 !py-0 ml-auto shrink-0 ${st.pill}`}>{st.label}</span>
                  </span>
                  <span className="block text-slate-600 truncate text-xs mt-0.5">{a.procedureName ?? "Clínica Geral"}{phone ? ` · ${fmtPhone(phone)}` : ""}</span>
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
  const selPhoneDigits = sel?.client?.phone?.replace(/\D/g, "") ?? "";
  const selPhone = selPhoneDigits.length >= 12 && selPhoneDigits.startsWith("55") ? selPhoneDigits : selPhoneDigits.length >= 10 ? `55${selPhoneDigits}` : "";
  const selPhoneHref = selPhone ? `https://wa.me/${selPhone}` : "";

  return (
    <div>
      <SectionHeader title="Agenda" icon={<ModuleIcon slug="agenda" size={20} />} subtitle={`${fmtDateLong(date)} · ${dayTotal} atendimento${dayTotal === 1 ? "" : "s"} · ${dayDone} concluído${dayDone === 1 ? "" : "s"}${dayMissing > 0 ? ` · ${dayMissing} falta${dayMissing === 1 ? "" : "s"}` : ""}`} />


      {/* Barra do dia */}
      <div className="card px-3 sm:px-4 py-3 flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <button className="btn-icon" onClick={() => setDate(shiftDay(date, -1))} aria-label="Dia anterior" title="Dia anterior"><ChevronLeft size={20} /></button>
          <button className={`h-10 px-4 rounded-full text-small font-semibold transition-colors ${isToday ? "bg-blue-600 text-white shadow-brand" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`} onClick={() => setDate(todayIso())}>Hoje</button>
          <button className="btn-icon" onClick={() => setDate(shiftDay(date, 1))} aria-label="Próximo dia" title="Próximo dia"><ChevronRight size={20} /></button>
        </div>
        <DateInput value={date} onChange={(v) => { if (v) setDate(v); }} label="Escolher data" wrapClassName="w-40" className="input-box !min-h-10 h-10 !py-0 text-sm font-medium" />
        <span className="text-sm font-semibold text-slate-800 hidden sm:block">{fmtDateLong(date)}</span>
        <input className="input-box !min-h-10 h-10 !py-0 text-sm w-52" placeholder="Buscar cliente na agenda..."
          value={buscaCliente} onChange={(e) => setBuscaCliente(e.target.value)} aria-label="Buscar cliente na agenda" />
        <span className="flex-1" />
        <button className="btn-ghost !min-h-10 text-small" onClick={() => setShowLegend((v) => !v)} aria-expanded={showLegend}>
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" aria-hidden="true" /> Legenda
        </button>
        <button className="btn-ghost !min-h-10 text-small" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
          <SlidersHorizontal size={15} aria-hidden="true" /> Filtros
        </button>
        <button className="btn-icon btn-icon-box" onClick={() => router.refresh()} aria-label="Atualizar agenda" title="Atualizar"><RefreshCw size={16} /></button>
      </div>

      {buscaCliente.trim().length >= 2 && (
        <div className="card mt-3 px-4 py-3 animate-fade-in">
          {appts.filter((a) => (a.client?.name ?? "").toLowerCase().includes(buscaCliente.trim().toLowerCase())).length === 0
            ? <p className="text-sm text-slate-500">Nenhum agendamento de cliente com esse nome na janela carregada (últimos 30 dias em diante).</p>
            : (
              <ul className="divide-y divide-slate-100">
                {appts.filter((a) => (a.client?.name ?? "").toLowerCase().includes(buscaCliente.trim().toLowerCase()))
                  .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0, 8)
                  .map((a) => (
                    <li key={a.id}>
                      <button className="w-full text-left py-2 text-sm hover:text-blue-700"
                        onClick={() => { setDate(a.date); setSelected(a); setBuscaCliente(""); }}>
                        <strong>{a.client?.name}</strong> · {a.date.split("-").reverse().join("/")} às {fmtTime24(a.time)} · {a.professional?.name ?? "—"} · {a.status}
                      </button>
                    </li>
                  ))}
              </ul>
            )}
        </div>
      )}

      {showLegend && (
        <div className="card mt-3 px-4 py-3 flex flex-wrap gap-x-4 gap-y-2 animate-fade-in">
          {Object.entries(STATUS_STYLE).filter(([k]) => k !== "Faltou").map(([k, v]) => (
            <span key={k} className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="w-3 h-3 rounded-small inline-block border border-black/10" style={{ background: v.bg, borderLeft: `3px solid ${v.border}` }} aria-hidden="true" />{v.label}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-4 mt-4 items-start">
        <div className="flex-1 min-w-0 w-full">
          {visibleProfs.length === 0 ? (
            <div className="card empty-state">
              <p className="text-slate-700 font-medium">Nenhum profissional para os filtros selecionados.</p>
              <p className="mt-1">Ajuste os filtros ao lado ou limpe a especialidade.</p>
            </div>
          ) : dayTotal === 0 ? (
            <div className="card empty-state mb-4">
              <p className="text-slate-700 font-medium">Dia livre — nenhum agendamento em {fmtDateLong(date)}.</p>
              <p className="mt-1">Toque em um horário livre na coluna do profissional para agendar.</p>
            </div>
          ) : null}
          {visibleProfs.length > 0 && (
            <HScroll count={visibleProfs.length} label="Rolar profissionais">{visibleProfs.map(renderColumn)}</HScroll>
          )}
        </div>

        {showFilters && (
          <aside className="w-full lg:w-[290px] shrink-0 card p-5 lg:sticky lg:top-[84px] animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="card-title flex items-center gap-2"><SlidersHorizontal size={16} aria-hidden="true" /> Filtros</h2>
              <button onClick={() => setShowFilters(false)} aria-label="Fechar filtros" title="Fechar filtros" className="btn-icon btn-icon-sm"><X size={16} aria-hidden="true" /></button>
            </div>
            <div className="mt-4">
              <div className="text-center font-semibold text-slate-700 text-sm">{calLabel}</div>
              <div className="grid grid-cols-7 text-center text-xs text-slate-400 mt-2">
                {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <span key={i} className="py-1">{d}</span>)}
                {calDays.map((d, i) => (
                  <button key={i} disabled={d === null} onClick={() => d && setDate(`${date.slice(0, 8)}${String(d).padStart(2, "0")}`)}
                    className={`h-8 flex items-center justify-center text-small rounded-full transition-colors ${d !== null && date.slice(0, 7) === today.slice(0, 7) && d === Number(today.slice(-2)) ? "bg-blue-600 text-white font-bold" : d === Number(date.slice(-2)) ? "bg-blue-50 text-blue-600 font-semibold" : "text-slate-700 hover:bg-slate-100"}`}>
                    {d ?? ""}
                  </button>
                ))}
              </div>
              <div className="text-right mt-1"><button onClick={() => setDate(todayIso())} className="text-blue-600 text-xs font-semibold">HOJE</button></div>
            </div>
            <div className="space-y-3 mt-4">
              <label className="field-label">Unidade
                <input className="input-box mt-1.5" value={unitName} disabled />
              </label>
              <label className="field-label">Profissional
                <SelectBusca className="input-box mt-1.5" value={profFilter} onChange={(e) => setProfFilter(e.target.value)}>
                  <option value="Todos">Todos</option>
                  {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Especialidade
                <SelectBusca className="input-box mt-1.5" value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
                  <option value="Todas">Todas</option>
                  {specialties.map((s) => <option key={s}>{s}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Intervalo da grade
                <SelectBusca className="input-box mt-1.5" value={interval} onChange={(e) => setInterval(Number(e.target.value))}>
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                </SelectBusca>
              </label>
              <button className="btn-primary w-full" onClick={() => { const p = visibleProfs[0]; if (p) openCreate(p.id, "08:00"); }}>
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
          subtitle={`${fmtDateLong(sel.date)} · ${fmtTime24(sel.time)} – ${toTime(toMin(sel.time) + (sel.durationMin || 30))} · ${sel.durationMin} min`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`pill ${selStyle.pill}`}>{selStyle.label}</span>
              <span className="text-sm text-slate-600">{sel.procedureName ?? "Clínica Geral"}</span>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Profissional</dt><dd className="font-medium text-slate-900 text-right">{sel.professional?.name ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Cadeira</dt><dd className="font-medium text-slate-900 text-right">{sel.chairName ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Especialidade</dt><dd className="font-medium text-slate-900 text-right">{sel.specialty ?? "Clínica Geral"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Telefone</dt><dd className="font-medium text-slate-900 text-right">{sel.client?.phone ? fmtPhone(sel.client.phone) : "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Observações</dt><dd className="font-medium text-slate-900 text-right">{sel.notes ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Agendado em</dt><dd className="font-medium text-slate-900 text-right">{new Date(sel.createdAt).toLocaleDateString("pt-BR")} às {new Date(sel.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", hour12: false })} · {userName}</dd></div>
            </dl>
            {selPhone && (
              <a href={selPhoneHref} target="_blank" rel="noreferrer" className="btn-ghost w-full">
                <MessageCircle size={16} className="text-emerald-600" aria-hidden="true" /> Conversar no WhatsApp
              </a>
            )}
            <div>
              <h3 className="card-title mb-2">Atualizar status</h3>
              <div className="grid grid-cols-3 gap-2">
                <button disabled={sel.status === "Confirmado" || sel.status === "Atendido"} onClick={() => changeStatus(sel.id, "Confirmado")} className="btn-ghost"><ThumbsUp size={15} /> Confirmar</button>
                <button disabled={sel.status === "Sala de Espera" || sel.status === "Atendido" || sel.status === "Falta"} onClick={() => changeStatus(sel.id, "Sala de Espera")} className="btn-ghost"><ThumbsUp size={15} /> Chegou</button>
                <button disabled={sel.status === "Em Atendimento" || sel.status === "Atendido" || sel.status === "Falta"} onClick={() => changeStatus(sel.id, "Em Atendimento")} className="btn-ghost"><DoorOpen size={15} /> Atender</button>
                <button disabled={sel.status === "Atendido"} onClick={() => changeStatus(sel.id, "Atendido")} className="btn-ghost"><DoorOpen size={15} /> Finalizar</button>
                <button disabled={sel.status === "Falta" || sel.status === "Atendido"} onClick={() => changeStatus(sel.id, "Falta")} className="btn-ghost"><UserX size={15} /> Faltou</button>
                <button disabled={sel.status === "Cancelado" || sel.status === "Atendido"} onClick={() => changeStatus(sel.id, "Cancelado")} className="btn-ghost"><UserX size={15} /> Cancelar</button>
              </div>
              <label className="field-label mt-3">Outro status
                <SelectBusca className="input-box mt-1.5" value={sel.status} onChange={(e) => changeStatus(sel.id, e.target.value)}>
                  {!STATUSES.includes(sel.status) && <option>{sel.status}</option>}
                  {STATUSES.map((st) => <option key={st}>{st}</option>)}
                </SelectBusca>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost" onClick={() => { setSelected(null); openEdit(sel); }}>Reagendar</button>
              <button className="btn-primary" onClick={() => { setSelected(null); openEdit(sel); }}>Editar agendamento</button>
            </div>
          </div>
        </Drawer>
      )}

      {/* Novo / editar agendamento — painel lateral */}
      {slot && (
        <Drawer
          title={slot.editing ? "Editar agendamento" : "Novo agendamento"}
          subtitle={slot.date ? `${fmtDateLong(slot.date)} às ${slot.time}` : undefined}
          onClose={() => setSlot(null)}
          footer={
            <div className="flex gap-2">
              <button onClick={saveSlot} disabled={saving || (!formClient && !slot.editing)} className="btn-primary flex-1">{saving ? "Salvando..." : "Salvar"}</button>
              <button onClick={() => setSlot(null)} className="btn-ghost">Cancelar</button>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="field-label">Data
                <DateInput wrapClassName="mt-1.5" value={slot.date} onChange={(v) => setSlot({ ...slot, date: v })} />
              </label>
              <label className="field-label">Hora
                <TimeInput wrapClassName="mt-1.5" value={slot.time} onChange={(v) => setSlot({ ...slot, time: v })} required label="Hora" />
              </label>
            </div>
            <label className="field-label">Cliente
              <SelectBusca className="input-box mt-1.5" value={formClient} onChange={(e) => setFormClient(e.target.value)}>
                {(slot.editing || clients.length === 0) && <option value="">Sem cliente</option>}
                {slot.editing?.clientId && !clients.some((c) => c.id === slot.editing?.clientId) && <option value={slot.editing.clientId}>{slot.editing.client?.name}</option>}
                {clients.map((c) => (
                  <optgroup key={c.id} label={c.phone ? fmtPhone(c.phone) : ""}><option value={c.id}>{c.name}</option></optgroup>
                ))}
              </SelectBusca>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field-label">Prestador
                <SelectBusca className="input-box mt-1.5" value={formProf} onChange={(e) => {
                  setFormProf(e.target.value);
                  const chair = professionals.find((p) => p.id === e.target.value)?.chair;
                  if (chair) setFormChair(chair);
                }}>
                  <option value="">Sem prestador</option>
                  {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Cadeira
                <SelectBusca className="input-box mt-1.5" value={formChair} onChange={(e) => setFormChair(e.target.value)} allowCustom>
                  <option value="">Sem cadeira</option>
                  {formChair && !chairOptions.includes(formChair) && <option value={formChair}>{formChair}</option>}
                  {chairOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Duração (min)
                <SelectBusca className="input-box mt-1.5" value={formDuration} onChange={(e) => setFormDuration(Number(e.target.value))}>
                  {![15, 30, 45, 60, 90, 120].includes(formDuration) && <option value={formDuration}>{formDuration} min</option>}
                  {[15, 30, 45, 60, 90, 120].map((d) => <option key={d} value={d}>{d} min</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Especialidade
                <SelectBusca className="input-box mt-1.5" value={formSpecialty} onChange={(e) => setFormSpecialty(e.target.value)} allowCustom>
                  {formSpecialty && !specialties.includes(formSpecialty) && <option value={formSpecialty}>{formSpecialty}</option>}
                  {specialties.map((sp) => <option key={sp}>{sp}</option>)}
                </SelectBusca>
              </label>
            </div>
            <label className="field-label">Procedimento
              <SelectBusca className="input-box mt-1.5" value={formProcedure} onChange={(e) => setFormProcedure(e.target.value)} allowCustom>
                {!procedureOptions.includes(formProcedure) && <option value={formProcedure}>{formProcedure || "—"}</option>}
                {procedureOptions.map((p) => <option key={p}>{p}</option>)}
              </SelectBusca>
            </label>
            <label className="field-label">Status
              <SelectBusca className="input-box mt-1.5" value={formStatus} onChange={(e) => setFormStatus(e.target.value)}>
                {!STATUSES.includes(formStatus) && <option>{formStatus}</option>}
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </SelectBusca>
            </label>
            <label className="field-label">Observações
              <input className="input-box mt-1.5" value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Ex.: MAN" />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={formEncaixe} onChange={(e) => setFormEncaixe(e.target.checked)} />
              Encaixe (agendar mesmo com conflito de prestador/cadeira)
            </label>
            {conflict && (
              <p className={`text-sm rounded-control px-3 py-2 ${formEncaixe ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`} role="alert">
                Conflito: {conflict.client?.name ?? "outro cliente"} já está às {fmtTime24(conflict.time)}–{toTime(toMin(conflict.time) + (conflict.durationMin || 30))}
                {" "}com {conflict.professional?.name ?? "o prestador"}{conflict.chairName ? ` na ${conflict.chairName}` : ""}.
                {formEncaixe ? " Vai salvar como encaixe." : " Marque Encaixe ou escolha outro horário."}
              </p>
            )}
            <p className="text-xs text-slate-500">Reagendar é trocar data/hora aqui e salvar. O agendamento aparece na grade assim que você salva, sem recarregar a página.</p>
          </div>
        </Drawer>
      )}
    </div>
  );
}
