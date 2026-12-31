"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarSync, Pencil, Plus, Trash2 } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import Drawer from "@/components/Drawer";
import LoadError from "@/components/LoadError";
import DateInput from "@/components/DateInput";
import TimeInput from "@/components/TimeInput";
import { SelectBusca } from "@/components/SelectBusca";
import { PAINEL_BLOCKS } from "@/lib/modules";
import { usePageParam } from "@/lib/usePageParam";
import { toast } from "@/lib/toast";
import { fmtDate, todayISO } from "@/lib/utils";
import { fmtPhone, fmtTime24 } from "@/lib/masks";
import {
  createRow, currentUnit, deleteRow, fetchAll, num, str, updateRow, type Row,
} from "@/components/internos/api";
import { Campo, Empty, Kpi, Loading, PrintButton, SheetHeader, Tabs } from "@/components/internos/ui";

type Attendance = Row & {
  time: string; patientName: string; professionalName: string; origin: string;
  specialty: string; period: string; date: string;
  clinicStatus: string; anamnesisStatus: string; indicationsDone: number;
  indicationsTotal: number; q1Status: string; indicatedFriend: string;
  installmentStatus: string; approvalStatus: string; q2Status: string; rescheduled: string;
};

const STATUS_VALUES = ["Pendente", "Concluido", "Faltou", "Cancelado", "Atraso superior ao tempo limite", "Indicação sem agendamento"] as const;
const STATUS_LABEL: Record<string, string> = { Concluido: "Concluído" };
const DOT: Record<string, string> = {
  Pendente: "#94a3b8", Concluido: "#059669", Faltou: "#dc2626", Cancelado: "#0f172a",
  "Atraso superior ao tempo limite": "#ca8a04", "Indicação sem agendamento": "#d97706",
};
const FIELDS = [
  ["clinicStatus", "Clínica"], ["anamnesisStatus", "Anamnese"], ["q1Status", "Q1"],
  ["indicatedFriend", "Indicou amigo"], ["installmentStatus", "Parcelamento"],
  ["approvalStatus", "Aprovação"], ["q2Status", "Q2"], ["rescheduled", "Reagendado"],
] as const;
type StatusField = (typeof FIELDS)[number][0];

/** indicatedFriend guarda status e, quando houver, o nome do indicado:
 *  "Concluido: Maria Silva". Sem nome, é só o status. */
const statusOf = (v: string) => STATUS_VALUES.find((s) => v === s || v.startsWith(`${s}:`)) ?? "Pendente";
const friendNameOf = (v: string) => {
  const s = statusOf(v);
  return v.startsWith(`${s}:`) ? v.slice(s.length + 1).trim() : "";
};
const label = (s: string) => STATUS_LABEL[s] ?? s;
const periodOfTime = (time: string) => (num(time.slice(0, 2)) < 12 ? "Manhã" : "Tarde");

function usePainel() {
  const [rows, setRows] = useState<Attendance[] | null>(null);
  const [appointments, setAppointments] = useState<Row[]>([]);
  const [clients, setClients] = useState<Row[]>([]);
  const [professionals, setProfessionals] = useState<Row[]>([]);
  const [unit, setUnit] = useState<{ id: string | null; name: string | null }>({ id: null, name: null });
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const [pdv, ap, cl, pr, un] = await Promise.all([
        fetchAll<Attendance>("pdvAttendances"), fetchAll("appointments"),
        fetchAll("clients"), fetchAll("professionals"), currentUnit(),
      ]);
      setRows(pdv); setAppointments(ap); setClients(cl); setProfessionals(pr); setUnit(un); setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão ao carregar o painel.");
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  return { rows, appointments, clients, professionals, unit, error, load, setRows };
}
type Painel = ReturnType<typeof usePainel>;

/** Bolinha de status clicável: abre o menu com todos os estados. */
function StatusDot({ row, field, fieldLabel, onChange }: {
  row: Attendance; field: StatusField; fieldLabel: string;
  onChange: (row: Attendance, field: StatusField, value: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const raw = str(row[field]);
  const status = statusOf(raw);
  const friend = field === "indicatedFriend" ? friendNameOf(raw) : "";
  return (
    <span className="relative inline-block">
      <button type="button" className="btn-icon btn-icon-box" aria-haspopup="menu" aria-expanded={open}
        title={`${fieldLabel}: ${label(status)}${friend ? ` (${friend})` : ""} — clique para mudar`}
        aria-label={`${fieldLabel} de ${row.patientName}: ${label(status)}. Clique para mudar.`}
        onClick={() => setOpen((o) => !o)}>
        <span className="inline-block w-3.5 h-3.5 rounded-full" style={{ background: DOT[status] }} />
      </button>
      {friend && <span className="block text-[11px] text-slate-500 max-w-24 truncate mx-auto">{friend}</span>}
      {open && (
        <>
          <span className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
          <span className="absolute z-20 right-0 top-full mt-1 w-60 card p-1.5 shadow-lg text-left" role="menu" aria-label={`${fieldLabel} de ${row.patientName}`}>
            {STATUS_VALUES.map((v) => (
              <button key={v} type="button" role="menuitem"
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-slate-50 ${v === status ? "font-semibold text-blue-700" : "text-slate-700"}`}
                onClick={async () => { setOpen(false); await onChange(row, field, v); }}>
                <span className="inline-block w-3 h-3 rounded-full shrink-0" style={{ background: DOT[v] }} />
                {label(v)}
              </button>
            ))}
          </span>
        </>
      )}
    </span>
  );
}

/* ---------- Gaveta: criar/editar atendimento + indicações ---------- */
function AtendimentoForm({ row, painel, date, onClose }: {
  row: Attendance | null; painel: Painel; date: string; onClose: () => void;
}) {
  const [patientName, setPatientName] = useState(row?.patientName ?? "");
  const [professionalName, setProfessionalName] = useState(row?.professionalName ?? "");
  const [time, setTime] = useState(row?.time ?? "08:00");
  const [day, setDay] = useState(row ? str(row.date).slice(0, 10) : date);
  const [specialty, setSpecialty] = useState(row?.specialty ?? "Clínica Geral");
  const [origin, setOrigin] = useState(row?.origin ?? "Normal");
  const [period, setPeriod] = useState(row?.period ?? periodOfTime(time));
  const [done, setDone] = useState(String(row?.indicationsDone ?? 0));
  const [total, setTotal] = useState(String(row?.indicationsTotal ?? 7));
  const [friendName, setFriendName] = useState(row ? friendNameOf(row.indicatedFriend) : "");
  const [friendStatus, setFriendStatus] = useState<string>(row ? statusOf(row.indicatedFriend) : "Pendente");
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!patientName.trim() || !professionalName.trim()) { toast("Informe paciente e prestador.", "err"); return; }
    if (!day) { toast("Informe a data do atendimento.", "err"); return; }
    const doneN = Math.max(0, Math.floor(num(done)));
    const totalN = Math.max(0, Math.floor(num(total)));
    if (doneN > totalN) { toast("Indicações feitas não podem passar do total.", "err"); return; }
    setSaving(true);
    const body: Record<string, unknown> = {
      patientName: patientName.trim(), professionalName: professionalName.trim(),
      time, date: day, specialty: specialty.trim() || "Clínica Geral", origin, period,
      indicationsDone: doneN, indicationsTotal: totalN,
      indicatedFriend: friendName.trim() ? `${friendStatus}: ${friendName.trim()}` : friendStatus,
    };
    try {
      if (row) await updateRow("pdvAttendances", row.id, body);
      else await createRow("pdvAttendances", body);
      toast(row ? "Atendimento atualizado." : "Atendimento criado no painel.");
      await painel.load(); onClose();
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível salvar o atendimento.", "err"); }
    finally { setSaving(false); }
  }
  async function remove() {
    if (!row || !window.confirm(`Excluir o atendimento de ${row.patientName} do painel?`)) return;
    try { await deleteRow("pdvAttendances", row.id); toast("Atendimento excluído do painel."); await painel.load(); onClose(); }
    catch (e) { toast(e instanceof Error ? e.message : "Não foi possível excluir.", "err"); }
  }
  return (
    <Drawer wide title={row ? `Atendimento — ${row.patientName}` : "Novo atendimento no painel"}
      subtitle={painel.unit.name ?? undefined} onClose={onClose}
      footer={<div className="flex gap-2">
        {row && <button className="btn-ghost !text-red-700" onClick={remove}><Trash2 size={15} />Excluir</button>}
        <button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>{saving ? "Salvando…" : "Salvar"}</button></div>}>
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo label="Paciente">
            <SelectBusca allowCustom className="input-box" value={patientName} onChange={(e) => setPatientName(e.target.value)}>
              <option value="">Busque um cliente ou digite…</option>
              {painel.clients.map((c) => (
                <optgroup key={c.id} label={c.phone ? fmtPhone(str(c.phone)) : "sem telefone"}>
                  <option value={str(c.name)}>{str(c.name)}</option>
                </optgroup>
              ))}
            </SelectBusca>
          </Campo>
          <Campo label="Prestador">
            <SelectBusca allowCustom className="input-box" value={professionalName} onChange={(e) => setProfessionalName(e.target.value)}>
              <option value="">Selecione ou digite…</option>
              {painel.professionals.map((p) => <option key={p.id} value={str(p.name)}>{str(p.name)}</option>)}
            </SelectBusca>
          </Campo>
          <Campo label="Data"><DateInput label="Data do atendimento" value={day} onChange={setDay} /></Campo>
          <Campo label="Hora (24h)"><TimeInput label="Hora do atendimento" value={time} onChange={(v) => { setTime(v); setPeriod(periodOfTime(v)); }} /></Campo>
          <Campo label="Período">
            <SelectBusca className="input-box" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option>Manhã</option><option>Tarde</option>
            </SelectBusca>
          </Campo>
          <Campo label="Origem">
            <SelectBusca allowCustom className="input-box" value={origin} onChange={(e) => setOrigin(e.target.value)}>
              {["Normal", "Indicação", "Agenda", "Captação", "Retorno", "Urgência"].map((o) => <option key={o}>{o}</option>)}
            </SelectBusca>
          </Campo>
          <Campo label="Especialidade">
            <SelectBusca allowCustom className="input-box" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
              {["Clínica Geral", "Ortodontia", "Implante", "Prótese", "Endodontia", "Periodontia", "Estética"].map((o) => <option key={o}>{o}</option>)}
            </SelectBusca>
          </Campo>
        </div>
        <fieldset className="card p-4">
          <legend className="font-semibold text-slate-800 px-1">Indicações</legend>
          <div className="grid sm:grid-cols-2 gap-4 mt-2">
            <Campo label="Indicações feitas">
              <input className="input-box" type="number" min={0} value={done} onChange={(e) => setDone(e.target.value)} />
            </Campo>
            <Campo label="Meta de indicações">
              <input className="input-box" type="number" min={0} value={total} onChange={(e) => setTotal(e.target.value)} />
            </Campo>
            <Campo label="Nome do indicado (amigo)">
              <input className="input-box" value={friendName} onChange={(e) => setFriendName(e.target.value)} placeholder="Quem o paciente indicou" />
            </Campo>
            <Campo label="Status da indicação do amigo">
              <SelectBusca className="input-box" value={friendStatus} onChange={(e) => setFriendStatus(e.target.value)}>
                {STATUS_VALUES.map((v) => <option key={v} value={v}>{label(v)}</option>)}
              </SelectBusca>
            </Campo>
          </div>
          <p className="text-xs text-slate-500 mt-3">As bolinhas de Clínica, Anamnese, Q1, Parcelamento, Aprovação, Q2 e Reagendado mudam direto na tabela, clicando nelas.</p>
        </fieldset>
      </div>
    </Drawer>
  );
}

function AtendimentosDoDia({ painel }: { painel: Painel }) {
  const [date, setDate] = useState(todayISO());
  const [period, setPeriod] = useState<"Manhã" | "Tarde">(new Date().getHours() < 12 ? "Manhã" : "Tarde");
  const [form, setForm] = useState<Attendance | "new" | null>(null);
  const [syncing, setSyncing] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const dayRows = useMemo(() => (painel.rows ?? [])
    .filter((r) => str(r.date).slice(0, 10) === date)
    .sort((a, b) => str(a.time).localeCompare(str(b.time))), [painel.rows, date]);
  const rows = dayRows.filter((r) => r.period === period);
  const count = (p: string) => dayRows.filter((r) => r.period === p).length;

  async function changeStatus(row: Attendance, field: StatusField, value: string) {
    const friend = field === "indicatedFriend" ? friendNameOf(row.indicatedFriend) : "";
    const finalValue = friend ? `${value}: ${friend}` : value;
    // Otimista: a bolinha muda na hora; se a API recusar, volta.
    painel.setRows((rs) => (rs ?? []).map((r) => (r.id === row.id ? { ...r, [field]: finalValue } : r)));
    try {
      if (field === "indicatedFriend" && friend) {
        await updateRow("pdvAttendances", row.id, { indicatedFriend: finalValue });
      } else {
        const r = await fetch("/api/pdv/status", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: row.id, field, value }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Não foi possível salvar o status.");
      }
      toast(`${row.patientName}: status atualizado para ${label(value)}.`);
    } catch (e) {
      painel.setRows((rs) => (rs ?? []).map((r) => (r.id === row.id ? row : r)));
      toast(e instanceof Error ? e.message : "Não foi possível salvar o status.", "err");
    }
  }

  async function syncAgenda() {
    setSyncing(true);
    try {
      const clientNames = new Map(painel.clients.map((c) => [c.id, str(c.name)]));
      const professionalNames = new Map(painel.professionals.map((p) => [p.id, str(p.name)]));
      const existing = new Set(dayRows.map((r) => `${r.patientName.toLowerCase()}|${fmtTime24(r.time)}`));
      const appts = painel.appointments.filter((a) =>
        str(a.date).slice(0, 10) === date && str(a.status) !== "Cancelado");
      let created = 0, skipped = 0;
      for (const a of appts) {
        const patientName = clientNames.get(str(a.clientId)) || "";
        const time = fmtTime24(str(a.time)) || "08:00";
        if (!patientName || existing.has(`${patientName.toLowerCase()}|${time}`)) { skipped++; continue; }
        await createRow("pdvAttendances", {
          time, patientName,
          professionalName: professionalNames.get(str(a.professionalId)) || "Prestador não informado",
          origin: "Agenda", specialty: str(a.specialty) || "Clínica Geral",
          period: periodOfTime(time), date,
          clinicStatus: str(a.status) === "Atendido" ? "Concluido" : str(a.status) === "Faltou" ? "Faltou" : "Pendente",
        });
        existing.add(`${patientName.toLowerCase()}|${time}`);
        created++;
      }
      toast(created
        ? `${created} atendimento(s) trazido(s) da Agenda de ${fmtDate(date)}${skipped ? `; ${skipped} já estavam no painel ou sem cliente vinculado` : ""}.`
        : `Nada novo na Agenda de ${fmtDate(date)}: ${appts.length} agendamento(s), todos já no painel ou sem cliente vinculado.`);
      await painel.load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não foi possível sincronizar com a Agenda.", "err");
    } finally { setSyncing(false); }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5 no-print">
        <Campo label="Data"><DateInput label="Data do painel" value={date} onChange={(v) => v && setDate(v)} /></Campo>
        <button type="button" className="btn-ghost" onClick={() => setDate(todayISO())}>Hoje</button>
        <Tabs label="Período do painel" tabs={["Manhã", "Tarde"] as const} active={period} onChange={setPeriod} />
        <span className="text-sm text-slate-500 pb-2">Manhã: {count("Manhã")} · Tarde: {count("Tarde")} · {painel.unit.name ?? "unidade da sessão"}</span>
        <span className="flex gap-2 ml-auto">
          <PrintButton sheetRef={sheetRef} title={`Painel de Atendimento ${fmtDate(date)} ${period}`} />
          <button className="btn-ghost" disabled={syncing} onClick={syncAgenda}>
            <CalendarSync size={16} />{syncing ? "Sincronizando…" : "Sincronizar com a Agenda"}
          </button>
          <button className="btn-primary" onClick={() => setForm("new")}><Plus size={16} />Novo atendimento</button>
        </span>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        <Kpi label={`Atendimentos em ${fmtDate(date)}`} value={dayRows.length} sub={`${count("Manhã")} manhã · ${count("Tarde")} tarde`} />
        <Kpi label="Clínica concluída" value={dayRows.filter((r) => statusOf(r.clinicStatus) === "Concluido").length} sub="bolinha verde em Clínica" />
        <Kpi label="Faltaram / cancelados" value={dayRows.filter((r) => ["Faltou", "Cancelado"].includes(statusOf(r.clinicStatus))).length} sub="no dia selecionado" />
        <Kpi label="Indicações do dia" value={`${dayRows.reduce((s, r) => s + num(r.indicationsDone), 0)}/${dayRows.reduce((s, r) => s + num(r.indicationsTotal), 0)}`} sub="feitas / meta somada" />
      </div>
      <p className="text-xs text-slate-500 mb-3 flex flex-wrap gap-x-3 gap-y-1 items-center no-print">
        <span>Legenda — clique na bolinha para mudar:</span>
        {STATUS_VALUES.map((s) => (
          <span key={s} className="inline-flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-full" style={{ background: DOT[s] }} />{label(s)}
          </span>
        ))}
      </p>
      <div ref={sheetRef} className="print-area">
        <SheetHeader title={`Painel de Atendimento — ${fmtDate(date)} · ${period}`} sub={painel.unit.name ?? ""} />
        {rows.length === 0 ? (
          <Empty>Nenhum atendimento na {period.toLowerCase()} de {fmtDate(date)} nesta unidade.
            Use “Sincronizar com a Agenda” para trazer os agendamentos do dia ou “Novo atendimento” para lançar na mão.</Empty>
        ) : (
          <div className="table-wrap"><table className="data-table min-w-[980px]">
            <thead><tr>
              <th>Hora</th><th>Paciente</th>
              {FIELDS.slice(0, 2).map(([, l]) => <th key={l} className="text-center">{l}</th>)}
              <th className="text-center">Indicações</th>
              {FIELDS.slice(2).map(([, l]) => <th key={l} className="text-center">{l}</th>)}
              <th aria-label="Ações" />
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="tabular-nums font-medium">{fmtTime24(r.time)}</td>
                  <td>
                    <button type="button" className="text-left" onClick={() => setForm(r)} aria-label={`Editar atendimento de ${r.patientName}`}>
                      <b className="text-slate-900">{r.patientName}</b>
                      <span className="block text-xs text-slate-500">{r.professionalName} · {r.origin} · {r.specialty}</span>
                    </button>
                  </td>
                  {FIELDS.slice(0, 2).map(([f, l]) => (
                    <td key={f} className="text-center"><StatusDot row={r} field={f} fieldLabel={l} onChange={changeStatus} /></td>
                  ))}
                  <td className="text-center">
                    <button type="button" className="btn-ghost !h-9 px-2.5 text-sm font-medium" onClick={() => setForm(r)}
                      aria-label={`Indicações de ${r.patientName}: ${r.indicationsDone} de ${r.indicationsTotal}. Clique para editar.`}>
                      {r.indicationsDone}/{r.indicationsTotal}
                    </button>
                  </td>
                  {FIELDS.slice(2).map(([f, l]) => (
                    <td key={f} className="text-center"><StatusDot row={r} field={f} fieldLabel={l} onChange={changeStatus} /></td>
                  ))}
                  <td><button className="btn-icon" title="Editar atendimento e indicações" aria-label={`Editar ${r.patientName}`} onClick={() => setForm(r)}><Pencil size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {form && <AtendimentoForm row={form === "new" ? null : form} painel={painel} date={date} onClose={() => setForm(null)} />}
    </div>
  );
}

function PainelPage() {
  const [active, setActive] = usePageParam("sub", [...PAINEL_BLOCKS]);
  const painel = usePainel();
  return (
    <div>
      <SectionHeader title="Painel Atendimento" subtitle="Andamento dos atendimentos do dia" icon={<ModuleIcon slug="painel-atendimento" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {painel.error ? <LoadError>{painel.error}</LoadError>
            : !painel.rows ? <Loading label="Carregando painel" />
            : <AtendimentosDoDia painel={painel} />}
        </InlineBlock>
      ) : (
        <><BlockHub blocks={[...PAINEL_BLOCKS]} onSelect={setActive} /><VoltarButton /></>
      )}
    </div>
  );
}

export default function PainelPageWrapper() {
  return <Suspense><PainelPage /></Suspense>;
}
