"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Plus, Send, Star, Trash2 } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import Drawer from "@/components/Drawer";
import LoadError from "@/components/LoadError";
import MonthInput from "@/components/MonthInput";
import { SelectBusca } from "@/components/SelectBusca";
import { NPS_BLOCKS } from "@/lib/modules";
import { usePageParam } from "@/lib/usePageParam";
import { toast } from "@/lib/toast";
import { fmtDate } from "@/lib/utils";
import { fmtPhone } from "@/lib/masks";
import {
  calcNps, createRow, currentUnit, deleteRow, fetchAll, inMonth, monthLabel,
  monthParts, npsZone, num, str, thisMonthISO, updateRow, type Row,
} from "@/components/internos/api";
import { Bar, Campo, Empty, Kpi, Loading, PrintButton, SheetHeader, Tabs } from "@/components/internos/ui";

type Survey = Row & { campaign: string; unitId?: string | null; month: number; year: number };
type Response = Row & {
  surveyId: string; participantName: string; score: number; comment?: string | null;
  origin?: string | null; category?: string | null; treatment?: string | null;
  motive?: string | null; professionalName?: string | null; date: string;
};

function useNps() {
  const [surveys, setSurveys] = useState<Survey[] | null>(null);
  const [allSurveys, setAllSurveys] = useState<Survey[]>([]);
  const [units, setUnits] = useState<Row[]>([]);
  const [responses, setResponses] = useState<Response[]>([]);
  const [clients, setClients] = useState<Row[]>([]);
  const [professionals, setProfessionals] = useState<Row[]>([]);
  const [appointments, setAppointments] = useState<Row[]>([]);
  const [dispatches, setDispatches] = useState<Row[]>([]);
  const [unit, setUnit] = useState<{ id: string | null; name: string | null }>({ id: null, name: null });
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const [sv, rs, cl, pr, ap, di, un, uns] = await Promise.all([
        // allUnits=1: campanhas de todas as unidades visíveis (Dashboard
        // "Todas" e ranking); Campanhas/Responder filtram a da sessão abaixo.
        fetchAll<Survey>("npsSurveys", { allUnits: "1" }), fetchAll<Response>("npsResponses"), fetchAll("clients"),
        fetchAll("professionals"), fetchAll("appointments"), fetchAll("messageDispatches"), currentUnit(),
        fetchAll("units"),
      ]);
      setAllSurveys(sv);
      setSurveys(un.id ? sv.filter((x) => x.unitId === un.id) : sv);
      setUnits(uns);
      setResponses(rs); setClients(cl); setProfessionals(pr);
      setAppointments(ap); setDispatches(di); setUnit(un); setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão ao carregar o NPS.");
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  return { surveys, allSurveys, units, responses, clients, professionals, appointments, dispatches, unit, error, load };
}
type Nps = ReturnType<typeof useNps>;

const scoreTone = (s: number) => (s >= 9 ? "#059669" : s >= 7 ? "#d97706" : "#dc2626");

function NpsSummary({ responses }: { responses: Response[] }) {
  const calc = calcNps(responses.map((r) => num(r.score)));
  const dist = Array.from({ length: 11 }, (_, s) => responses.filter((r) => num(r.score) === s).length);
  const maxDist = Math.max(...dist, 1);
  return (
    <div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <Kpi label="NPS" value={calc.nps === null ? "—" : calc.nps} sub={npsZone(calc.nps)} />
        <Kpi label="Respostas" value={calc.total} sub="no período selecionado" />
        <Kpi label="Promotores (9–10)" value={calc.promoters} sub={calc.total ? `${Math.round((calc.promoters / calc.total) * 100)}% das respostas` : undefined} />
        <Kpi label="Neutros (7–8) · Detratores (0–6)" value={`${calc.neutrals} · ${calc.detractors}`}
          sub={calc.total ? `${Math.round((calc.detractors / calc.total) * 100)}% detratores` : undefined} />
      </div>
      <div className="card p-4 sm:p-5 mt-4">
        <h3 className="font-semibold text-slate-800 mb-3">Distribuição das notas</h3>
        {calc.total === 0 ? <p className="text-sm text-slate-500">Nenhuma resposta no período. Registre em “Responder Pesquisa” ou dispare uma campanha.</p> : (
          <div className="space-y-1.5">
            {dist.map((count, score) => (
              <div key={score} className="flex items-center gap-3 text-sm">
                <span className="w-6 text-right tabular-nums font-medium" style={{ color: scoreTone(score) }}>{score}</span>
                <span className="flex-1"><Bar pct={(count / maxDist) * 100} tone={scoreTone(score)} /></span>
                <span className="w-10 tabular-nums text-slate-500">{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ResponsesTable({ responses, surveys, units, onDelete }: { responses: Response[]; surveys: Survey[]; units?: Row[]; onDelete?: (r: Response) => void }) {
  if (!responses.length) return <Empty>Nenhuma resposta neste recorte.</Empty>;
  const campaignName = new Map(surveys.map((s) => [s.id, s.campaign]));
  const surveyUnit = new Map(surveys.map((s) => [s.id, s.unitId]));
  const unitName = new Map((units ?? []).map((u) => [u.id, str(u.name)]));
  return (
    <div className="table-wrap"><table className="data-table min-w-[760px]">
      <thead><tr><th>Data</th><th>Participante</th><th>Nota</th><th>Comentário</th><th>Tratamento</th><th>Prestador</th><th>Origem</th><th>Campanha</th>{units && <th>Unidade</th>}{onDelete && <th aria-label="Ações" />}</tr></thead>
      <tbody>
        {[...responses].sort((a, b) => str(b.date).localeCompare(str(a.date))).map((r) => (
          <tr key={r.id}>
            <td className="whitespace-nowrap">{fmtDate(r.date)}</td>
            <td className="font-medium">{r.participantName}</td>
            <td><span className="inline-flex items-center gap-1 font-bold" style={{ color: scoreTone(num(r.score)) }}><Star size={14} />{num(r.score)}</span></td>
            <td className="max-w-64">{str(r.comment) || "—"}</td>
            <td>{str(r.treatment) || "—"}</td><td>{str(r.professionalName) || "—"}</td>
            <td>{str(r.origin) || "—"}</td><td>{campaignName.get(r.surveyId) ?? "—"}</td>
            {units && <td>{unitName.get(str(surveyUnit.get(r.surveyId))) ?? "—"}</td>}
            {onDelete && <td><button className="btn-icon" title="Excluir resposta" aria-label={`Excluir resposta de ${r.participantName}`} onClick={() => onDelete(r)}><Trash2 size={16} /></button></td>}
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}

/** Ranking completo: toda unidade visível entra, com ou sem resposta no mês. */
function unitRanking(nps: Nps, month: number, year: number) {
  const monthSurveys = nps.allSurveys.filter((sv) => sv.month === month && sv.year === year);
  return nps.units.map((u) => {
    const svs = monthSurveys.filter((sv) => sv.unitId === u.id);
    const ids = new Set(svs.map((sv) => sv.id));
    const rs = nps.responses.filter((r) => ids.has(r.surveyId));
    return {
      id: u.id, name: str(u.name), session: u.id === nps.unit.id,
      campaigns: svs.length, calc: calcNps(rs.map((r) => num(r.score))),
    };
  }).sort((a, b) => (b.calc.nps ?? -999) - (a.calc.nps ?? -999) || b.calc.total - a.calc.total || a.name.localeCompare(b.name));
}

function UnitRankingTable({ rows }: { rows: ReturnType<typeof unitRanking> }) {
  if (!rows.length) return <Empty>Nenhuma unidade visível para montar o ranking.</Empty>;
  return (
    <div className="table-wrap"><table className="data-table min-w-[720px]">
      <thead><tr><th>#</th><th>Unidade</th><th>NPS</th><th>Respostas</th><th>Promotores</th><th>Neutros</th><th>Detratores</th><th>Campanhas no mês</th></tr></thead>
      <tbody>{rows.map((r, i) => (
        <tr key={r.id}>
          <td>{r.calc.total ? i + 1 : "—"}</td>
          <td className="font-medium">{r.name}{r.session && <span className="text-xs text-slate-400"> (sessão atual)</span>}</td>
          <td className="font-bold">{r.calc.nps === null ? "—" : r.calc.nps}</td>
          <td>{r.calc.total}</td><td>{r.calc.promoters}</td><td>{r.calc.neutrals}</td><td>{r.calc.detractors}</td>
          <td>{r.campaigns}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

/* ---------- Dashboard ---------- */
function Dashboard({ nps, monthIso, setMonthIso }: { nps: Nps; monthIso: string; setMonthIso: (v: string) => void }) {
  const [scope, setScope] = useState<"Unidade atual" | "Todas as unidades">("Unidade atual");
  const { month, year } = monthParts(monthIso);
  const surveysMonth = (nps.surveys ?? []).filter((s) => s.month === month && s.year === year);
  const allSurveysMonth = nps.allSurveys.filter((s) => s.month === month && s.year === year);
  const ids = new Set((scope === "Unidade atual" ? surveysMonth : allSurveysMonth).map((s) => s.id));
  const responses = nps.responses.filter((r) => ids.has(r.surveyId));
  const ranking = unitRanking(nps, month, year);
  const sheetRef = useRef<HTMLDivElement>(null);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5 no-print">
        <Campo label="Mês"><MonthInput label="Mês do NPS" value={monthIso} onChange={(v) => v && setMonthIso(v)} /></Campo>
        <Tabs label="Escopo do NPS" tabs={["Unidade atual", "Todas as unidades"] as const} active={scope} onChange={setScope} />
        <PrintButton sheetRef={sheetRef} title={`NPS ${monthLabel(month, year)}`} />
      </div>
      <div ref={sheetRef} className="print-area">
        <SheetHeader title={`NPS ${monthLabel(month, year)} — ${scope}`} sub={nps.unit.name ?? ""} />
        <p className="text-sm text-slate-500 mb-4">
          {scope === "Unidade atual"
            ? <>Respostas das campanhas de {monthLabel(month, year)} de <b>{nps.unit.name ?? "unidade da sessão"}</b> ({surveysMonth.length} campanha(s)).</>
            : <>Respostas das campanhas de {monthLabel(month, year)} de <b>todas as unidades</b> ({allSurveysMonth.length} campanha(s)).</>}
          {" "}O NPS é calculado das respostas (promotores 9–10 menos detratores 0–6), nunca de contador gravado.
        </p>
        <NpsSummary responses={responses} />
        {scope === "Todas as unidades" && (<>
          <h3 className="section-title mt-7 mb-3">Ranking de unidades — {monthLabel(month, year)}</h3>
          <UnitRankingTable rows={ranking} />
        </>)}
        <h3 className="section-title mt-7 mb-3">Respostas do período</h3>
        <ResponsesTable responses={responses} surveys={scope === "Unidade atual" ? (nps.surveys ?? []) : nps.allSurveys}
          units={scope === "Todas as unidades" ? nps.units : undefined} />
      </div>
    </div>
  );
}

/* ---------- Campanhas ---------- */
const CHANNELS = ["WhatsApp", "SMS", "E-mail", "Ligação CRC"] as const;
const SHOT_FIELD: Record<string, string> = { WhatsApp: "whatsappShots", SMS: "smsShots", "E-mail": "emailShots", "Ligação CRC": "crcCalls" };

function Disparar({ survey, nps, onClose }: { survey: Survey; nps: Nps; onClose: () => void }) {
  const link = typeof window !== "undefined"
    ? `${window.location.origin}/oraldents/nps?sub=${encodeURIComponent("Responder Pesquisa")}&campanha=${survey.id}` : "";
  const attendedIds = useMemo(() => new Set(nps.appointments
    .filter((a) => inMonth(a.date, survey.month, survey.year) && str(a.status) === "Atendido")
    .map((a) => str(a.clientId)).filter(Boolean)), [nps.appointments, survey]);
  const attended = nps.clients.filter((c) => attendedIds.has(c.id));
  const [allClients, setAllClients] = useState(attended.length === 0);
  const pool = allClients ? nps.clients : attended;
  const [selected, setSelected] = useState<Set<string>>(() => new Set((attended.length ? attended : nps.clients).map((c) => c.id)));
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("WhatsApp");
  const [message, setMessage] = useState(
    `Olá! Queremos saber como foi seu atendimento na Oraldents. Responda nossa pesquisa rápida (nota de 0 a 10): ${link}`);
  const [saving, setSaving] = useState(false);
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  async function register() {
    const targets = pool.filter((c) => selected.has(c.id));
    if (!targets.length) { toast("Selecione pelo menos um cliente para o disparo.", "err"); return; }
    setSaving(true);
    try {
      for (const c of targets) {
        await createRow("messageDispatches", {
          campaignId: survey.id, channel, recipientName: str(c.name),
          phone: str(c.phone) || null, message, status: "Pendente",
        });
      }
      const field = SHOT_FIELD[channel];
      await updateRow("npsSurveys", survey.id, { [field]: num((survey as Row)[field]) + targets.length }).catch(() => null);
      toast(`${targets.length} disparo(s) registrado(s) em ${channel}. O envio acontece pelo canal; aqui fica o registro e o link da pesquisa.`);
      await nps.load(); onClose();
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível registrar os disparos.", "err"); }
    finally { setSaving(false); }
  }
  return (
    <Drawer wide title={`Disparar — ${survey.campaign}`} subtitle={`Campanha de ${monthLabel(survey.month, survey.year)} · ${nps.unit.name ?? ""}`}
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={register}><Send size={15} />{saving ? "Registrando…" : `Registrar disparo (${selected.size})`}</button></div>}>
      <div className="space-y-4">
        <Campo label="Link de resposta da pesquisa">
          <span className="flex gap-2">
            <input className="input-box flex-1" readOnly value={link} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn-ghost shrink-0" onClick={() => { navigator.clipboard?.writeText(link); toast("Link copiado."); }}>
              <Copy size={15} />Copiar
            </button>
          </span>
        </Campo>
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo label="Canal">
            <SelectBusca className="input-box" value={channel} onChange={(e) => setChannel(e.target.value as (typeof CHANNELS)[number])}>
              {CHANNELS.map((c) => <option key={c}>{c}</option>)}
            </SelectBusca>
          </Campo>
          <Campo label="Quem recebe">
            <SelectBusca className="input-box" value={allClients ? "todos" : "atendidos"}
              onChange={(e) => { const all = e.target.value === "todos"; setAllClients(all); setSelected(new Set((all ? nps.clients : attended).map((c) => c.id))); }}>
              <option value="atendidos">Atendidos em {monthLabel(survey.month, survey.year)} ({attended.length})</option>
              <option value="todos">Todos os clientes da unidade ({nps.clients.length})</option>
            </SelectBusca>
          </Campo>
        </div>
        <Campo label="Mensagem">
          <textarea className="input-box" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Campo>
        <div>
          <p className="field-label mb-2">Clientes ({selected.size} selecionado(s) de {pool.length})</p>
          {pool.length === 0 ? <Empty>Nenhum cliente {allClients ? "cadastrado nesta unidade" : `atendido em ${monthLabel(survey.month, survey.year)}`}. Troque para “Todos os clientes” ou cadastre clientes antes.</Empty> : (
            <div className="card divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {pool.map((c) => (
                <label key={c.id} className="flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer hover:bg-slate-50">
                  <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
                  <span className="font-medium text-slate-800">{str(c.name)}</span>
                  <span className="text-slate-500">{c.phone ? fmtPhone(str(c.phone)) : "sem telefone"}</span>
                </label>
              ))}
            </div>
          )}
        </div>
        <p className="text-xs text-slate-500">Registrar o disparo grava um registro por cliente (status Pendente) para acompanhamento em Relatórios. O envio em si é feito pelo canal escolhido (WhatsApp/SMS/e-mail/ligação).</p>
      </div>
    </Drawer>
  );
}

function Campanhas({ nps, monthIso, setMonthIso }: { nps: Nps; monthIso: string; setMonthIso: (v: string) => void }) {
  const { month, year } = monthParts(monthIso);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [dispatch, setDispatch] = useState<Survey | null>(null);
  const surveys = [...(nps.surveys ?? [])].sort((a, b) => b.year - a.year || b.month - a.month);
  async function create() {
    if (!name.trim()) { toast("Informe o nome da campanha.", "err"); return; }
    setSaving(true);
    try {
      await createRow("npsSurveys", { campaign: name.trim(), month, year });
      toast(`Campanha criada para ${monthLabel(month, year)}.`); setName(""); setCreating(false); await nps.load();
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível criar a campanha.", "err"); }
    finally { setSaving(false); }
  }
  async function remove(s: Survey) {
    if (!window.confirm(`Excluir a campanha "${s.campaign}" e as respostas dela?`)) return;
    try { await deleteRow("npsSurveys", s.id); toast("Campanha excluída."); await nps.load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Não foi possível excluir.", "err"); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5">
        <Campo label="Mês da nova campanha"><MonthInput label="Mês da campanha" value={monthIso} onChange={(v) => v && setMonthIso(v)} /></Campo>
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Nova campanha</button>
        <p className="text-sm text-slate-500 pb-2">{nps.unit.name ?? "Unidade da sessão"}</p>
      </div>
      {surveys.length === 0 ? <Empty>Nenhuma campanha nesta unidade ainda. Crie a campanha do mês e dispare para os clientes atendidos.</Empty> : (
        <div className="table-wrap"><table className="data-table min-w-[720px]">
          <thead><tr><th>Campanha</th><th>Mês</th><th>Respostas</th><th>NPS (das respostas)</th><th>Disparos registrados</th><th aria-label="Ações" /></tr></thead>
          <tbody>
            {surveys.map((s) => {
              const rs = nps.responses.filter((r) => r.surveyId === s.id);
              const calc = calcNps(rs.map((r) => num(r.score)));
              const shots = nps.dispatches.filter((d) => str(d.campaignId) === s.id).length;
              return (
                <tr key={s.id}>
                  <td className="font-medium">{s.campaign}</td><td>{monthLabel(s.month, s.year)}</td>
                  <td>{calc.total}</td><td>{calc.nps === null ? "—" : `${calc.nps} (${npsZone(calc.nps)})`}</td><td>{shots}</td>
                  <td><span className="flex gap-1 justify-end">
                    <button className="btn-ghost !h-9 text-sm" onClick={() => setDispatch(s)}><Send size={14} />Disparar</button>
                    <button className="btn-icon" title="Excluir campanha" aria-label={`Excluir campanha ${s.campaign}`} onClick={() => remove(s)}><Trash2 size={16} /></button>
                  </span></td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      )}
      {creating && (
        <Drawer title="Nova campanha de NPS" subtitle={`${monthLabel(month, year)} · ${nps.unit.name ?? ""}`} onClose={() => setCreating(false)}
          footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setCreating(false)}>Cancelar</button>
            <button className="btn-primary flex-1" disabled={saving} onClick={create}>{saving ? "Criando…" : "Criar campanha"}</button></div>}>
          <Campo label="Nome da campanha">
            <input className="input-box" autoFocus value={name} onChange={(e) => setName(e.target.value)}
              placeholder={`Ex.: Pesquisa de satisfação ${monthLabel(month, year)}`} />
          </Campo>
          <p className="text-xs text-slate-500 mt-3">Depois de criar, use “Disparar” para gerar a lista de clientes atendidos no mês, copiar o link de resposta e registrar os disparos.</p>
        </Drawer>
      )}
      {dispatch && <Disparar survey={dispatch} nps={nps} onClose={() => setDispatch(null)} />}
    </div>
  );
}

/* ---------- Responder ---------- */
const ORIGINS = ["WhatsApp", "SMS", "E-mail", "Ligação CRC", "Presencial", "Aplicativo"];
const TREATMENTS = ["Clínica Geral", "Ortodontia", "Implante", "Prótese", "Endodontia", "Periodontia", "Estética", "Sem tratamento"];

function Responder({ nps }: { nps: Nps }) {
  const searchParams = useSearchParams();
  const surveys = [...(nps.surveys ?? [])].sort((a, b) => b.year - a.year || b.month - a.month);
  const [surveyId, setSurveyId] = useState(searchParams.get("campanha") ?? "");
  const [participant, setParticipant] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [treatment, setTreatment] = useState("");
  const [professional, setProfessional] = useState("");
  const [origin, setOrigin] = useState("WhatsApp");
  const [motive, setMotive] = useState("");
  const [saving, setSaving] = useState(false);
  const effectiveSurvey = surveys.some((s) => s.id === surveyId) ? surveyId : surveys[0]?.id ?? "";
  async function save() {
    if (!effectiveSurvey) { toast("Crie uma campanha em Campanhas antes de registrar respostas.", "err"); return; }
    if (!participant.trim()) { toast("Informe quem respondeu.", "err"); return; }
    if (score === null) { toast("Escolha a nota de 0 a 10.", "err"); return; }
    setSaving(true);
    try {
      await createRow("npsResponses", {
        surveyId: effectiveSurvey, participantName: participant.trim(), score,
        comment: comment.trim() || null, treatment: treatment || null,
        professionalName: professional || null, origin, motive: motive.trim() || null,
        date: new Date().toISOString(),
      });
      toast(`Resposta de ${participant.trim()} registrada com nota ${score}.`);
      setParticipant(""); setScore(null); setComment(""); setMotive("");
      await nps.load();
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível registrar a resposta.", "err"); }
    finally { setSaving(false); }
  }
  async function remove(r: Response) {
    if (!window.confirm(`Excluir a resposta de ${r.participantName}?`)) return;
    try { await deleteRow("npsResponses", r.id); toast("Resposta excluída."); await nps.load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Não foi possível excluir.", "err"); }
  }
  const recent = nps.responses.filter((r) => surveys.some((s) => s.id === r.surveyId)).slice(0, 50);
  return (
    <div className="grid xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 items-start">
      <div className="card p-5 sm:p-6">
        <h3 className="section-title mb-4">Registrar resposta</h3>
        {surveys.length === 0 && <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
          Ainda não há campanha nesta unidade. Crie em <b>Campanhas</b> e volte aqui — a resposta precisa pertencer a uma campanha.</p>}
        <div className="space-y-4">
          <Campo label="Campanha">
            <SelectBusca className="input-box" value={effectiveSurvey} onChange={(e) => setSurveyId(e.target.value)}>
              <option value="">Selecione…</option>
              {surveys.map((s) => <option key={s.id} value={s.id}>{s.campaign} — {monthLabel(s.month, s.year)}</option>)}
            </SelectBusca>
          </Campo>
          <Campo label="Quem respondeu">
            <SelectBusca allowCustom className="input-box" value={participant} onChange={(e) => setParticipant(e.target.value)}>
              <option value="">Busque um cliente ou digite o nome…</option>
              {nps.clients.map((c) => (
                <optgroup key={c.id} label={c.phone ? fmtPhone(str(c.phone)) : "sem telefone"}>
                  <option value={str(c.name)}>{str(c.name)}</option>
                </optgroup>
              ))}
            </SelectBusca>
          </Campo>
          <div>
            <p className="field-label mb-2">Nota — de 0 a 10, quanto recomenda a clínica?</p>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Nota de 0 a 10">
              {Array.from({ length: 11 }, (_, s) => (
                <button key={s} type="button" role="radio" aria-checked={score === s} onClick={() => setScore(s)}
                  className="w-10 h-10 rounded-lg border font-semibold tabular-nums transition-all"
                  style={score === s
                    ? { background: scoreTone(s), color: "#fff", borderColor: scoreTone(s) }
                    : { background: "#fff", color: scoreTone(s), borderColor: "#e2e8f0" }}>
                  {s}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">0–6 detrator · 7–8 neutro · 9–10 promotor</p>
          </div>
          <Campo label="Comentário">
            <textarea className="input-box" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="O que o cliente disse…" />
          </Campo>
          <div className="grid sm:grid-cols-2 gap-4">
            <Campo label="Tratamento">
              <SelectBusca allowCustom className="input-box" value={treatment} onChange={(e) => setTreatment(e.target.value)}>
                <option value="">Selecione…</option>{TREATMENTS.map((t) => <option key={t}>{t}</option>)}
              </SelectBusca>
            </Campo>
            <Campo label="Prestador">
              <SelectBusca allowCustom className="input-box" value={professional} onChange={(e) => setProfessional(e.target.value)}>
                <option value="">Selecione…</option>
                {nps.professionals.map((p) => <option key={p.id} value={str(p.name)}>{str(p.name)}</option>)}
              </SelectBusca>
            </Campo>
            <Campo label="Origem da resposta">
              <SelectBusca className="input-box" value={origin} onChange={(e) => setOrigin(e.target.value)}>
                {ORIGINS.map((o) => <option key={o}>{o}</option>)}
              </SelectBusca>
            </Campo>
            <Campo label="Motivo (opcional)">
              <input className="input-box" value={motive} onChange={(e) => setMotive(e.target.value)} placeholder="Ex.: atraso, estrutura, dentista…" />
            </Campo>
          </div>
          <button className="btn-primary w-full" disabled={saving} onClick={save}>{saving ? "Registrando…" : "Registrar resposta"}</button>
        </div>
      </div>
      <div>
        <h3 className="section-title mb-3">Respostas recentes desta unidade</h3>
        <ResponsesTable responses={recent} surveys={surveys} onDelete={remove} />
      </div>
    </div>
  );
}

/* ---------- Relatórios ---------- */
const REPORT_TABS = ["Notas", "Disparos por canal", "Participantes por unidade", "Retorno mensal", "Ranking unidades", "Ranking prestadores"] as const;

function Relatorios({ nps, monthIso, setMonthIso }: { nps: Nps; monthIso: string; setMonthIso: (v: string) => void }) {
  const [tab, setTab] = useState<(typeof REPORT_TABS)[number]>("Notas");
  const { month, year } = monthParts(monthIso);
  const sheetRef = useRef<HTMLDivElement>(null);
  const surveys = nps.surveys ?? [];
  const period = nps.responses.filter((r) => inMonth(r.date, month, year));
  const mine = new Set(surveys.map((s) => s.id));
  const periodMine = period.filter((r) => mine.has(r.surveyId));
  const dispatchesPeriod = nps.dispatches.filter((d) => inMonth(d.createdAt, month, year));

  const byChannel = CHANNELS.map((c) => {
    const rows = dispatchesPeriod.filter((d) => str(d.channel) === c);
    return { c, total: rows.length, pendentes: rows.filter((d) => str(d.status) === "Pendente").length };
  }).filter((x) => x.total > 0);

  const months6 = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(year, month - 1 - (5 - i), 1);
    const m = d.getMonth() + 1, y = d.getFullYear();
    const rs = nps.responses.filter((r) => inMonth(r.date, m, y));
    const calc = calcNps(rs.map((r) => num(r.score)));
    return { m, y, calc, shots: nps.dispatches.filter((x) => inMonth(x.createdAt, m, y)).length };
  });

  const rankingUnits = unitRanking(nps, month, year);
  const monthCampaignIds = new Set(nps.allSurveys.filter((sv) => sv.month === month && sv.year === year).map((sv) => sv.id));
  const periodCampaigns = nps.responses.filter((r) => monthCampaignIds.has(r.surveyId));

  const byProfessional = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const r of period) {
      const key = str(r.professionalName).trim() || "Sem prestador informado";
      map.set(key, [...(map.get(key) ?? []), num(r.score)]);
    }
    return [...map.entries()].map(([name, scores]) => ({ name, calc: calcNps(scores) }))
      .sort((a, b) => (b.calc.nps ?? -999) - (a.calc.nps ?? -999) || b.calc.total - a.calc.total);
  }, [period]);

  const rankingTable = (rows: { name: string; calc: ReturnType<typeof calcNps> }[], firstCol: string) => (
    rows.length === 0 || rows.every((r) => r.calc.total === 0)
      ? <Empty>Sem respostas em {monthLabel(month, year)} para montar o ranking.</Empty>
      : <div className="table-wrap"><table className="data-table min-w-[620px]">
          <thead><tr><th>#</th><th>{firstCol}</th><th>NPS</th><th>Respostas</th><th>Promotores</th><th>Neutros</th><th>Detratores</th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={r.name}><td>{i + 1}</td><td className="font-medium">{r.name}</td>
              <td className="font-bold">{r.calc.nps === null ? "—" : r.calc.nps}</td>
              <td>{r.calc.total}</td><td>{r.calc.promoters}</td><td>{r.calc.neutrals}</td><td>{r.calc.detractors}</td></tr>
          ))}</tbody>
        </table></div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-4 no-print">
        <Campo label="Mês"><MonthInput label="Mês do relatório" value={monthIso} onChange={(v) => v && setMonthIso(v)} /></Campo>
        <PrintButton sheetRef={sheetRef} title={`NPS ${tab} ${monthLabel(month, year)}`} />
      </div>
      <div className="mb-5 no-print"><Tabs label="Relatórios de NPS" tabs={REPORT_TABS} active={tab} onChange={setTab} /></div>
      <div ref={sheetRef} className="print-area">
        <SheetHeader title={`NPS — ${tab} · ${monthLabel(month, year)}`} sub={nps.unit.name ?? ""} />
        {tab === "Notas" && (<>
          <NpsSummary responses={period} />
          <h3 className="section-title mt-7 mb-3">Respostas de {monthLabel(month, year)} (todas as unidades)</h3>
          <ResponsesTable responses={period} surveys={nps.allSurveys} units={nps.units} />
        </>)}
        {tab === "Disparos por canal" && (
          byChannel.length === 0
            ? <Empty>Nenhum disparo registrado em {monthLabel(month, year)} nesta unidade. Dispare uma campanha em Campanhas.</Empty>
            : <div className="table-wrap"><table className="data-table min-w-[520px]">
                <thead><tr><th>Canal</th><th>Disparos registrados</th><th>Pendentes de envio</th><th>Respostas no mês</th></tr></thead>
                <tbody>{byChannel.map((x) => (
                  <tr key={x.c}><td className="font-medium">{x.c}</td><td>{x.total}</td><td>{x.pendentes}</td>
                    <td>{periodMine.filter((r) => str(r.origin).toLowerCase().includes(x.c.toLowerCase().replace("ligação crc", "liga"))).length}</td></tr>
                ))}</tbody>
              </table></div>
        )}
        {tab === "Participantes por unidade" && (<>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
            {rankingUnits.map((r) => (
              <Kpi key={r.id} label={r.name} value={r.calc.total}
                sub={`participante(s) em ${monthLabel(month, year)} · NPS ${r.calc.nps === null ? "—" : r.calc.nps}`} />
            ))}
          </div>
          <ResponsesTable responses={periodCampaigns} surveys={nps.allSurveys} units={nps.units} />
        </>)}
        {tab === "Retorno mensal" && (
          <div className="table-wrap"><table className="data-table min-w-[620px]">
            <thead><tr><th>Mês</th><th>NPS</th><th>Respostas</th><th>Promotores</th><th>Detratores</th><th>Disparos registrados (unidade)</th></tr></thead>
            <tbody>{months6.map((x) => (
              <tr key={`${x.y}-${x.m}`}><td className="font-medium">{monthLabel(x.m, x.y)}</td>
                <td className="font-bold">{x.calc.nps === null ? "—" : x.calc.nps}</td>
                <td>{x.calc.total}</td><td>{x.calc.promoters}</td><td>{x.calc.detractors}</td><td>{x.shots}</td></tr>
            ))}</tbody>
          </table></div>
        )}
        {tab === "Ranking unidades" && (<>
          <p className="text-sm text-slate-500 mb-4">Todas as unidades, pelo NPS das respostas das campanhas de {monthLabel(month, year)}.</p>
          <UnitRankingTable rows={rankingUnits} />
        </>)}
        {tab === "Ranking prestadores" && rankingTable(byProfessional, "Prestador")}
      </div>
    </div>
  );
}

function NpsPage() {
  const [active, setActive] = usePageParam("sub", [...NPS_BLOCKS]);
  const [monthIso, setMonthIso] = useState(thisMonthISO());
  const nps = useNps();
  return (
    <div>
      <SectionHeader title="NPS" subtitle="Pesquisa de satisfação calculada das respostas" icon={<ModuleIcon slug="nps" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {nps.error ? <LoadError>{nps.error}</LoadError>
            : !nps.surveys ? <Loading label="Carregando NPS" />
            : active === "Campanhas" ? <Campanhas nps={nps} monthIso={monthIso} setMonthIso={setMonthIso} />
            : active === "Responder Pesquisa" ? <Responder nps={nps} />
            : active === "Relatórios" ? <Relatorios nps={nps} monthIso={monthIso} setMonthIso={setMonthIso} />
            : <Dashboard nps={nps} monthIso={monthIso} setMonthIso={setMonthIso} />}
        </InlineBlock>
      ) : (
        <><BlockHub blocks={[...NPS_BLOCKS]} onSelect={setActive} /><VoltarButton /></>
      )}
    </div>
  );
}

export default function NpsPageWrapper() {
  return <Suspense><NpsPage /></Suspense>;
}
