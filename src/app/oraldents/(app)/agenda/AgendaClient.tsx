"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Clock, Users, SlidersHorizontal, TriangleAlert, Lock, Search, Calculator, Pencil, MessageCircle, ThumbsUp, DoorOpen, UserX, ChevronRight, RefreshCw, X } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";

type Prof = { id: string; name: string; cro: string | null; chair: string | null; specialty: string | null };
type Appt = {
  id: string; date: string; time: string; durationMin: number; status: string;
  procedureName: string | null; notes: string | null; createdAt: string;
  client: { name: string; phone: string | null } | null; professional: { name: string } | null;
};

const ROW_H = 32; // px por 15 min
const DAY_START = 8 * 60;
const DAY_END = 20 * 60;

const LEGEND: [string, string][] = [
  ["Cliente Cadastrado", "#DBE6EC"], ["Ficha Rápida", "#FDE68A"],
  ["Cliente Atendido Sem Procedimento", "#C3EAB4"], ["Cliente Atendido Com Procedimento", "#B7D9F9"],
  ["Cliente Chegou", "#FFE592"], ["Cliente Faltou", "#FF6363"], ["Pagou Hoje", "#F5D5B8"],
  ["Horário Bloqueado", "#9CA3AF"], ["Compromisso Prestador", "#99F6E4"],
];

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
function statusColor(a: Appt): string {
  if (a.status === "Falta" || a.status === "Faltou") return "#FF6363";
  if (a.status === "Chegou") return "#FFE592";
  if (a.status === "Atendido") return a.procedureName ? "#B7D9F9" : "#C3EAB4";
  return "#DBE6EC";
}
function statusLabel(s: string) {
  return { "Falta": "Cliente Faltou", "Faltou": "Cliente Faltou", "Chegou": "Cliente Chegou", "Atendido": "Cliente Atendido", "Confirmado": "Cliente Confirmado", "Agendado": "Cliente Cadastrado", "Remarcado": "Cliente Remarcado" }[s] ?? s;
}

export default function AgendaClient({ professionals, appointments, clients, specialties, unitName, userName }: {
  professionals: Prof[]; appointments: Appt[]; clients: { id: string; name: string }[]; specialties: string[]; unitName: string; userName: string;
}) {
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(todayIso());
  const [profFilter, setProfFilter] = useState("Todos");
  const [specFilter, setSpecFilter] = useState("Todas");
  const [interval, setInterval] = useState(15);
  const [agendaGeral, setAgendaGeral] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [selected, setSelected] = useState<Appt | null>(null);
  const [createSlot, setCreateSlot] = useState<{ profId: string; time: string } | null>(null);
  const [formClient, setFormClient] = useState(clients[0]?.id ?? "");
  const [formStatus, setFormStatus] = useState("Agendado");
  const [formNotes, setFormNotes] = useState("");
  const [formProcedure, setFormProcedure] = useState("Avaliação Clínica");
  const legendRef = useRef<HTMLDivElement>(null);

  useEffect(() => { const t = setTimeout(() => setLoading(false), 1200); return () => clearTimeout(t); }, []);

  const dayAppts = useMemo(() => appointments.filter((a) => a.date === date), [appointments, date]);
  const visibleProfs = useMemo(() => {
    let list = professionals;
    if (profFilter !== "Todos") list = list.filter((p) => p.id === profFilter);
    if (specFilter !== "Todas") list = list.filter((p) => (p.specialty ?? "Clínica Geral") === specFilter);
    if (!agendaGeral && profFilter === "Todos") list = list.slice(0, 2);
    return list;
  }, [professionals, profFilter, specFilter, agendaGeral]);

  async function changeStatus(id: string, s: string) {
    await fetch(`/api/crud/appointments?id=${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: s }) });
    location.reload();
  }
  async function create() {
    if (!createSlot) return;
    await fetch("/api/crud/appointments", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: `${date}T00:00:00.000Z`, time: createSlot.time, clientId: formClient, professionalId: createSlot.profId, specialty: specFilter === "Todas" ? "Clínica Geral" : specFilter, procedureName: formProcedure, durationMin: 30, status: formStatus, notes: formNotes }),
    });
    setCreateSlot(null); location.reload();
  }

  const today = todayIso();
  const calDays = useMemo(() => {
    const [y, m] = date.split("-").map(Number);
    const first = new Date(y, m - 1, 1).getDay();
    const last = new Date(y, m, 0).getDate();
    const days: (number | null)[] = Array(first).fill(null);
    for (let d = 1; d <= last; d++) days.push(d);
    return days;
  }, [date]);
  const calLabel = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  function renderColumn(p: Prof) {
    const appts = dayAppts.filter((a) => a.professional?.name === p.name).sort((a, b) => toMin(a.time) - toMin(b.time));
    const totalMin = DAY_END - DAY_START;
    // faixas vazias (mescladas) entre agendamentos
    const ranges: { start: number; end: number }[] = [];
    let cursor = DAY_START;
    for (const a of appts) {
      const s = toMin(a.time), e = s + (a.durationMin || 30);
      if (s > cursor) ranges.push({ start: cursor, end: s });
      cursor = Math.max(cursor, e);
    }
    if (cursor < DAY_END) ranges.push({ start: cursor, end: DAY_END });
    const count = appts.length;
    return (
      <div key={p.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden" style={{ width: 590, maxWidth: "100%" }}>
        <div className="flex items-center gap-3 px-4 py-3 border-b">
          <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-lg shrink-0">{p.name.replace(/^(Dra?\.?|Dr\.?)\s*/i, "").charAt(0).toUpperCase()}</span>
          <div className="flex-1 min-w-0">
            <div className="text-slate-900 font-semibold uppercase truncate" style={{ fontSize: 16 }}>{p.name}</div>
            <div className="text-gray-500" style={{ fontSize: 13 }}>{p.chair ?? "Consultório"} | CRO: {p.cro ?? "—"}</div>
          </div>
          <span className="flex items-center gap-1.5" title="Agendamentos">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">{count}</span>
            <span className="text-gray-400" aria-hidden="true"><CalendarDays size={16} /></span>
            <span className="text-gray-400" aria-hidden="true"><Clock size={16} /></span>
            <span className="text-gray-400" aria-hidden="true"><Users size={16} /></span>
          </span>
        </div>
        <div className="relative overflow-y-auto" style={{ height: 640 }}>
          <div className="relative" style={{ height: (totalMin / 15) * ROW_H }}>
            {/* linhas de hora */}
            {Array.from({ length: 13 }, (_, i) => {
              const h = 8 + i;
              const hourAppts = appts.filter((a) => toMin(a.time) >= h * 60 && toMin(a.time) < (h + 1) * 60);
              const faltas = hourAppts.filter((a) => a.status === "Falta" || a.status === "Faltou").length;
              const remarcados = hourAppts.filter((a) => a.status === "Remarcado").length;
              return (
                <div key={h} className="absolute left-0 right-0 border-t border-gray-100 flex" style={{ top: ((h * 60 - DAY_START) / 15) * ROW_H, height: ROW_H * 4 }}>
                  <div className="w-[70px] shrink-0 pl-2 pt-1 text-gray-500" style={{ fontSize: 14 }}>
                    {String(h).padStart(2, "0")}:00
                    <span className="flex gap-1 mt-0.5">
                      {faltas > 0 && <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center" title={`${faltas} Cancelado(s)`}>{faltas}</span>}
                      {remarcados > 0 && <span className="w-4 h-4 rounded-full bg-blue-500 text-white text-[10px] flex items-center justify-center" title={`${remarcados} Remarcado(s)`}>{remarcados}</span>}
                    </span>
                  </div>
                </div>
              );
            })}
            {/* faixas vazias */}
            {ranges.map((r, i) => (
              <button key={`e-${i}`} onClick={() => setCreateSlot({ profId: p.id, time: toTime(r.start) })}
                className="absolute left-[70px] right-2 rounded-md hover:bg-blue-50 text-left px-3 text-gray-400 flex items-start pt-2"
                style={{ top: ((r.start - DAY_START) / 15) * ROW_H + 2, height: ((r.end - r.start) / 15) * ROW_H - 4, fontSize: 13 }}>
                Nada agendado. Clique para adicionar.
              </button>
            ))}
            {/* agendamentos */}
            {appts.map((a) => {
              const s = toMin(a.time), e = s + (a.durationMin || 30);
              const phone = a.client?.phone ? ` (${a.client.phone.replace(/\D/g, "").slice(0, 2)}) ${a.client.phone.replace(/^\(\d{2}\)\s*/, "")}` : "";
              return (
                <button key={a.id} onClick={() => setSelected(a)}
                  className="absolute left-[70px] right-2 rounded-md px-3 py-1.5 text-left overflow-hidden border-2 border-transparent"
                  style={{ top: ((s - DAY_START) / 15) * ROW_H + 1, height: ((e - s) / 15) * ROW_H - 2, background: statusColor(a) }}>
                  <span className="block text-slate-900 font-semibold truncate" style={{ fontSize: 13 }}>{a.time} - {toTime(e)} ▪ {a.client?.name ?? "Cliente"}{phone}</span>
                  {a.notes && <span className="block text-slate-900 uppercase truncate" style={{ fontSize: 12 }}>{a.notes}</span>}
                  <span className="block text-slate-900 truncate" style={{ fontSize: 12 }}><b>Tratamento:</b> {a.procedureName ?? "Clínica Geral"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SectionHeader title="Agenda" icon={<ModuleIcon slug="agenda" size={20} />} />

      {/* legenda */}
      <div className="flex items-center gap-3 bg-white rounded-lg px-3 py-2.5 border border-gray-100">
        <div ref={legendRef} className="flex items-center gap-4 overflow-x-auto flex-1 whitespace-nowrap py-0.5" style={{ scrollbarWidth: "thin" }}>
          {LEGEND.map(([n, c]) => (
            <span key={n} className="flex items-center gap-1.5 text-gray-600 text-xs shrink-0">
              <span className="w-3 h-3 rounded-sm inline-block border border-gray-300" style={{ background: c }} />{n}
            </span>
          ))}
        </div>
        <button onClick={() => legendRef.current?.scrollBy({ left: 300, behavior: "smooth" })} aria-label="Rolar legenda" title="Rolar legenda" className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50 shrink-0"><ChevronRight size={20} /></button>
        <button onClick={() => location.reload()} title="Atualizar agenda" aria-label="Atualizar agenda" className="w-9 h-9 rounded-full border border-slate-300 flex items-center justify-center text-blue-600 hover:bg-blue-50 shrink-0"><RefreshCw size={16} /></button>
        {!showFilters && <button onClick={() => setShowFilters(true)} className="btn-ghost text-sm shrink-0">Filtros</button>}
      </div>

      <div className="flex items-center gap-3 mt-4">
        <span className="text-sm text-gray-700">Agenda Geral</span>
        <button role="switch" aria-checked={agendaGeral} onClick={() => setAgendaGeral(!agendaGeral)}
          className="w-12 h-6 rounded-full relative" style={{ background: agendaGeral ? "#2563EB" : "#9A9B9E" }}>
          <span className="absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all" style={{ left: agendaGeral ? 26 : 2 }} />
        </button>
      </div>

      {loading ? (
        <p className="text-center text-slate-500 py-24">Nenhuma agenda para ser exibida.</p>
      ) : (
        <div className="flex gap-5 mt-4 items-start">
          <div className="flex flex-wrap gap-5 flex-1 min-w-0">
            {visibleProfs.length === 0 ? <p className="text-slate-500 py-10">Nenhum profissional encontrado para os filtros selecionados.</p> : visibleProfs.map(renderColumn)}
          </div>
          {showFilters && (
            <aside className="w-[290px] shrink-0 bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-slate-900 font-bold flex items-center gap-2" style={{ fontSize: 16 }}><span aria-hidden="true"><SlidersHorizontal size={18} /></span> Filtros</h2>
                <button onClick={() => setShowFilters(false)} aria-label="Fechar filtros" title="Fechar filtros" className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
              </div>
              <div className="mt-4">
                <div className="text-center font-semibold text-gray-700 capitalize">{calLabel}</div>
                <div className="grid grid-cols-7 text-center text-xs text-gray-500 mt-2">
                  {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i}>{d}</span>)}
                  {calDays.map((d, i) => (
                    <button key={i} disabled={d === null} onClick={() => d && setDate(`${date.slice(0, 8)}${String(d).padStart(2, "0")}`)}
                      className={`h-8 flex items-center justify-center text-sm rounded-full ${d !== null && date.slice(0, 7) === today.slice(0, 7) && d === Number(today.slice(-2)) ? "bg-blue-600 text-white font-bold" : d === Number(date.slice(-2)) ? "bg-blue-50 text-blue-600 font-semibold" : "text-gray-700 hover:bg-gray-100"}`}>
                      {d ?? ""}
                    </button>
                  ))}
                </div>
                <div className="text-right mt-1"><button onClick={() => setDate(todayIso())} className="text-blue-600 text-xs font-semibold">HOJE</button></div>
              </div>
              <div className="space-y-4 mt-4">
                <label className="relative block">
                  <span className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-slate-900 z-10">Unidade</span>
                  <input className="w-full h-[45px] px-3 border border-gray-300 rounded-md bg-white text-gray-800" value={unitName} disabled />
                </label>
                <label className="relative block">
                  <span className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-slate-900 z-10">Profissionais</span>
                  <select className="w-full h-[45px] px-3 border border-gray-300 rounded-md bg-white text-gray-800 outline-none" value={profFilter} onChange={(e) => setProfFilter(e.target.value)}>
                    <option value="Todos">Todos</option>
                    {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label className="relative block">
                  <span className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-slate-900 z-10">Especialidade</span>
                  <select className="w-full h-[45px] px-3 border border-gray-300 rounded-md bg-white text-gray-800 outline-none" value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
                    <option value="Todas">Todas</option>
                    {specialties.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <label className="relative block">
                  <span className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-slate-900 z-10">Intervalo</span>
                  <select className="w-full h-[45px] px-3 border border-gray-300 rounded-md bg-white text-gray-800 outline-none" value={interval} onChange={(e) => setInterval(Number(e.target.value))}>
                    <option value={15}>15 min</option>
                    <option value={30}>30 min</option>
                  </select>
                </label>
              </div>
            </aside>
          )}
        </div>
      )}
      <VoltarButton />

      {/* modal de agendamento */}
      {selected && (() => {
        const s = toMin(selected.time), e = s + (selected.durationMin || 30);
        const isFaltou = selected.status === "Falta" || selected.status === "Faltou";
        const isAtendido = selected.status === "Atendido";
        const isChegou = selected.status === "Chegou";
        const created = new Date(selected.createdAt);
        const tel = selected.client?.phone?.replace(/\D/g, "") ?? "";
        return (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl w-full p-6 relative overflow-y-auto" style={{ maxWidth: 470, maxHeight: 590 }}>
              <button onClick={() => setSelected(null)} aria-label="Fechar" title="Fechar" className="absolute top-4 right-5 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={20} /></button>
              <div className="flex gap-2">
                {[
                  { Icon: TriangleAlert, title: "Bloquear horário" },
                  { Icon: Lock, title: "Detalhes do agendamento" },
                  { Icon: Search, title: "Remarcar" },
                  { Icon: Calculator, title: "Cliente faltou" },
                ].map(({ Icon, title }, i) => (
                  <button key={i} title={title}
                    className="w-9 h-9 rounded-md bg-blue-600 text-white flex items-center justify-center"
                    onClick={() => { if (i === 3) changeStatus(selected.id, "Falta"); }}>
                    <Icon size={18} />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-5">
                <span className="w-4 h-4 rounded-sm inline-block" style={{ background: statusColor(selected) }} />
                <span className="text-slate-900 font-semibold">{statusLabel(selected.status)}</span>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className="font-bold uppercase text-slate-900" style={{ fontSize: 18 }}>{selected.client?.name ?? "Cliente"}</span>
                <span className="text-gray-400 inline-flex" aria-hidden="true"><Pencil size={13} /></span>
              </div>
              <p className="text-gray-600 mt-1">{fmtDateLong(selected.date)} | {selected.time} - {toTime(e)}</p>
              <span className="inline-flex items-center gap-1 mt-3 px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-sm">
                {selected.durationMin} minuto(s) <span className="text-gray-400 inline-flex" aria-hidden="true"><Pencil size={13} /></span>
              </span>
              <p className="text-gray-700 mt-4">Origem do agendamento: Normal</p>
              <p className="text-gray-700 mt-2">Observações: {selected.notes ?? "—"} <span className="text-gray-400 inline-flex" aria-hidden="true"><Pencil size={13} /></span></p>
              <div className="flex items-center gap-2 mt-4 text-gray-700">
                <span className="text-gray-400 inline-flex" aria-hidden="true"><MessageCircle size={18} /></span>
                <span>Conversar pelo Whatsapp</span>
                <span className="text-gray-500 text-sm">Tel.: {tel ? `55${tel}` : "—"}</span>
              </div>
              <div className="flex items-center gap-2 mt-2 text-gray-700">
                <span>Área de Orçamentos</span>
                <span className="text-blue-600 text-sm underline cursor-pointer">Abrir a Área de Orçamentos</span>
                <span className="text-gray-400" aria-hidden="true">↗</span>
              </div>
              <p className="text-xs text-gray-500 mt-4">
                Agendado no dia {created.toLocaleDateString("pt-BR")} às {created.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}hrs por: {userName}
              </p>
              <div className="flex gap-3 mt-6">
                <button disabled={isChegou || isAtendido || isFaltou} onClick={() => changeStatus(selected.id, "Chegou")}
                  className="flex-1 h-11 rounded-full bg-gray-200 text-gray-700 font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                  <span aria-hidden="true" className="inline-flex"><ThumbsUp size={16} /></span> Chegou
                </button>
                <button disabled={isAtendido || isFaltou} onClick={() => changeStatus(selected.id, "Atendido")}
                  className="flex-1 h-11 rounded-full bg-gray-200 text-gray-700 font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                  <span aria-hidden="true" className="inline-flex"><DoorOpen size={16} /></span> Finalizar
                </button>
                <button disabled={isFaltou} onClick={() => changeStatus(selected.id, "Falta")}
                  className="flex-1 h-11 rounded-full bg-gray-200 text-gray-700 font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                  <span aria-hidden="true" className="inline-flex"><UserX size={16} /></span> Faltou
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* modal de novo agendamento */}
      {createSlot && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-6 relative">
            <button onClick={() => setCreateSlot(null)} aria-label="Fechar" title="Fechar" className="absolute top-4 right-5 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            <h2 className="text-slate-900 font-light" style={{ fontSize: 26 }}>Novo agendamento</h2>
            <p className="text-gray-600 mt-1">{fmtDateLong(date)} às {createSlot.time}</p>
            <div className="space-y-4 mt-5">
              <label className="block text-sm text-slate-900">Cliente
                <select className="input-box mt-1" value={formClient} onChange={(e) => setFormClient(e.target.value)}>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="block text-sm text-slate-900">Procedimento
                <select className="input-box mt-1" value={formProcedure} onChange={(e) => setFormProcedure(e.target.value)}>
                  {["Avaliação Clínica", "Limpeza e Profilaxia", "Restauração", "Manutenção Ortodôntica", "Implante Dentário", "Prótese Total", "Radiografia Panorâmica"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label className="block text-sm text-slate-900">Status
                <select className="input-box mt-1" value={formStatus} onChange={(e) => setFormStatus(e.target.value)}>
                  {["Agendado", "Confirmado", "Atendido", "Falta", "Remarcado", "Retorno"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="block text-sm text-slate-900">Observações
                <input className="input-box mt-1" value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Ex.: MAN" />
              </label>
              <div className="flex gap-3">
                <button onClick={create} className="btn-primary flex-1">Salvar agendamento</button>
                <button onClick={() => setCreateSlot(null)} className="btn-ghost">Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
