"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Plus, Search, Trash2, Trophy } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import Drawer from "@/components/Drawer";
import LoadError from "@/components/LoadError";
import MonthInput from "@/components/MonthInput";
import { SelectBusca } from "@/components/SelectBusca";
import { BI_BLOCKS, BI_CATEGORIES, BI_GROUPS } from "@/lib/modules";
import { usePageParam } from "@/lib/usePageParam";
import { toast } from "@/lib/toast";
import { brl, fmtDate, slugify, todayISO } from "@/lib/utils";
import {
  AUTO_SOURCES, autoValue, createRow, currentUnit, deleteRow, fetchAll, fmtValue,
  inMonth, loadAutoData, monthLabel, monthParts, num, pctLabel, pctOfGoal, str,
  thisMonthISO, updateRow, type AutoData, type Indicator, type Row,
} from "@/components/internos/api";
import { Bar, Campo, Empty, Kpi, Loading, PrintButton, SheetHeader } from "@/components/internos/ui";

type BiValue = Row & { indicatorId: string; unitId?: string | null; month: number; year: number; value: unknown };
type Resolved = { value: number | null; origin: "lançado" | "automático" | null; row: BiValue | null; pct: number | null };

function useBi(monthIso: string) {
  const { month, year } = monthParts(monthIso);
  const [indicators, setIndicators] = useState<Indicator[] | null>(null);
  const [values, setValues] = useState<BiValue[]>([]);
  const [units, setUnits] = useState<Row[]>([]);
  const [unit, setUnit] = useState<{ id: string | null; name: string | null }>({ id: null, name: null });
  const [auto, setAuto] = useState<AutoData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const [inds, vals, uns, un, autoData] = await Promise.all([
        fetchAll<Indicator>("biIndicators"),
        fetchAll<BiValue>("biValues", { month: String(month), year: String(year) }),
        fetchAll("units"), currentUnit(), loadAutoData(month, year),
      ]);
      setIndicators(inds); setValues(vals); setUnits(uns); setUnit(un); setAuto(autoData); setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão ao carregar o BI.");
    }
  }, [month, year]);
  useEffect(() => { load(); }, [load]);
  const resolve = useCallback((ind: Indicator): Resolved => {
    const row = values.find((v) => v.indicatorId === ind.id) ?? null;
    if (row) { const value = num(row.value); return { value, origin: "lançado", row, pct: pctOfGoal(ind, value) }; }
    const value = auto ? autoValue(ind, auto, month, year) : null;
    return { value, origin: value === null ? null : "automático", row: null, pct: pctOfGoal(ind, value) };
  }, [values, auto, month, year]);
  return { indicators, values, units, unit, auto, error, load, resolve, month, year };
}
type Bi = ReturnType<typeof useBi>;

const parseDecimal = (t: string) => {
  const n = Number(t.replace(/\./g, "").replace(",", "."));
  return t.trim() === "" || Number.isNaN(n) ? null : n;
};
const decimalText = (v: unknown) => (v === null || v === undefined || v === "" ? "" : String(num(v)).replace(".", ","));

/* ---------- Gaveta: lançar valor do mês ---------- */
function LancarValor({ ind, bi, onClose }: { ind: Indicator; bi: Bi; onClose: () => void }) {
  const current = bi.resolve(ind);
  const [text, setText] = useState(current.row ? decimalText(current.row.value) : "");
  const [saving, setSaving] = useState(false);
  async function save() {
    const value = parseDecimal(text);
    if (value === null) { toast("Informe o valor do mês.", "err"); return; }
    setSaving(true);
    try {
      if (current.row) await updateRow("biValues", current.row.id, { value });
      else await createRow("biValues", { indicatorId: ind.id, month: bi.month, year: bi.year, value });
      toast(`Valor de ${ind.name} lançado para ${monthLabel(bi.month, bi.year)}.`);
      await bi.load(); onClose();
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível lançar o valor.", "err"); }
    finally { setSaving(false); }
  }
  return (
    <Drawer title={`Lançar valor — ${ind.name}`} subtitle={`${monthLabel(bi.month, bi.year)} · ${bi.unit.name ?? "unidade da sessão"}`}
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>{saving ? "Salvando…" : "Salvar valor"}</button></div>}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Meta: <b>{fmtValue(ind, num(ind.goal) || null)}</b>
          {current.origin === "automático" && <> · hoje o valor é <b>automático</b> ({fmtValue(ind, current.value)}); lançar aqui passa a valer o valor manual.</>}
          {current.origin === "lançado" && <> · valor lançado atual: <b>{fmtValue(ind, current.value)}</b>.</>}
        </p>
        <Campo label={`Valor de ${monthLabel(bi.month, bi.year)} (${str(ind.unitMeasure) || "unidade"})`}>
          <input className="input-box" inputMode="decimal" autoFocus placeholder="0,00" value={text}
            onChange={(e) => setText(e.target.value.replace(/[^\d.,-]/g, ""))} />
        </Campo>
      </div>
    </Drawer>
  );
}

/* ---------- Gaveta: criar/editar indicador ---------- */
function IndicadorForm({ ind, bi, onClose }: { ind: Indicator | null; bi: Bi; onClose: () => void }) {
  const [name, setName] = useState(ind?.name ?? "");
  const [groupName, setGroupName] = useState(ind?.groupName ?? "");
  const [category, setCategory] = useState(str(ind?.category));
  const [unitMeasure, setUnitMeasure] = useState(ind?.unitMeasure ?? "%");
  const [goal, setGoal] = useState(decimalText(ind?.goal));
  const [maxGoal, setMaxGoal] = useState(decimalText(ind?.maxGoal));
  const [lowerIsBetter, setLowerIsBetter] = useState(!!ind?.lowerIsBetter);
  const [autoSource, setAutoSource] = useState(str(ind?.autoSource));
  const [saving, setSaving] = useState(false);
  const groups = [...new Set([...BI_GROUPS, ...(bi.indicators ?? []).map((i) => i.groupName)])];
  const categories = [...new Set([...BI_CATEGORIES, ...(bi.indicators ?? []).map((i) => str(i.category)).filter(Boolean)])];
  async function save() {
    if (!name.trim() || !groupName.trim()) { toast("Informe nome e grupo do indicador.", "err"); return; }
    const goalValue = parseDecimal(goal);
    if (goalValue === null) { toast("Informe a meta do indicador.", "err"); return; }
    setSaving(true);
    const body: Record<string, unknown> = {
      name: name.trim(), groupName: groupName.trim(), category: category.trim() || null,
      unitMeasure, goal: goalValue, maxGoal: parseDecimal(maxGoal), lowerIsBetter,
      autoSource: autoSource || null,
    };
    try {
      if (ind) await updateRow("biIndicators", ind.id, body);
      else {
        let slug = slugify(name).replace(/-/g, "_") || "indicador";
        if ((bi.indicators ?? []).some((i) => i.slug === slug)) slug = `${slug}_${Date.now().toString(36)}`;
        await createRow("biIndicators", { ...body, slug });
      }
      toast(ind ? "Indicador atualizado." : "Indicador criado.");
      await bi.load(); onClose();
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível salvar o indicador.", "err"); }
    finally { setSaving(false); }
  }
  async function remove() {
    if (!ind || !window.confirm(`Excluir o indicador "${ind.name}" e os valores lançados dele?`)) return;
    try {
      await deleteRow("biIndicators", ind.id);
      toast("Indicador excluído."); await bi.load(); onClose();
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível excluir.", "err"); }
  }
  return (
    <Drawer title={ind ? "Editar indicador" : "Novo indicador"} onClose={onClose}
      footer={<div className="flex gap-2">
        {ind && <button className="btn-ghost !text-red-700" onClick={remove}><Trash2 size={15} />Excluir</button>}
        <button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>{saving ? "Salvando…" : "Salvar"}</button></div>}>
      <div className="space-y-4">
        <Campo label="Nome"><input className="input-box" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Receita do mês" /></Campo>
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo label="Grupo">
            <SelectBusca allowCustom className="input-box" value={groupName} onChange={(e) => setGroupName(e.target.value)}>
              <option value="">Selecione ou digite…</option>
              {groups.map((g) => <option key={g}>{g}</option>)}
            </SelectBusca>
          </Campo>
          <Campo label="Categoria">
            <SelectBusca allowCustom className="input-box" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Sem categoria</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </SelectBusca>
          </Campo>
          <Campo label="Unidade de medida">
            <SelectBusca className="input-box" value={unitMeasure} onChange={(e) => setUnitMeasure(e.target.value)}>
              <option value="%">% (percentual)</option><option value="R$">R$ (reais)</option><option value="un">un (quantidade)</option>
            </SelectBusca>
          </Campo>
          <Campo label="Fonte automática">
            <SelectBusca className="input-box" value={autoSource} onChange={(e) => setAutoSource(e.target.value)}>
              <option value="">Manual (lançar o valor)</option>
              {Object.entries(AUTO_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </SelectBusca>
          </Campo>
          <Campo label="Meta do mês"><input className="input-box" inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value.replace(/[^\d.,-]/g, ""))} placeholder="0,00" /></Campo>
          <Campo label="Meta máxima (opcional)"><input className="input-box" inputMode="decimal" value={maxGoal} onChange={(e) => setMaxGoal(e.target.value.replace(/[^\d.,-]/g, ""))} placeholder="0,00" /></Campo>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={lowerIsBetter} onChange={(e) => setLowerIsBetter(e.target.checked)} />
          Menor é melhor (ex.: % de faltas, despesa)
        </label>
        <p className="text-xs text-slate-500">Com fonte automática, o valor do mês é calculado dos dados do ERP; um lançamento manual no mês passa a valer no lugar do automático.</p>
      </div>
    </Drawer>
  );
}

/* ---------- Detalhe do indicador ---------- */
function IndicadorDetalhe({ ind, bi, onClose, onLaunch, onEdit }: {
  ind: Indicator; bi: Bi; onClose: () => void; onLaunch: () => void; onEdit: () => void;
}) {
  const [history, setHistory] = useState<BiValue[] | null>(null);
  useEffect(() => {
    fetchAll<BiValue>("biValues", { indicatorId: ind.id }).then(setHistory).catch(() => setHistory([]));
  }, [ind.id]);
  const months = useMemo(() => {
    const out: { month: number; year: number; value: number | null; origin: string | null }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(bi.year, bi.month - 1 - i, 1);
      const m = d.getMonth() + 1, y = d.getFullYear();
      const row = (history ?? []).find((v) => v.month === m && v.year === y);
      const auto = !row && bi.auto ? autoValue(ind, bi.auto, m, y) : null;
      out.push({ month: m, year: y, value: row ? num(row.value) : auto, origin: row ? "lançado" : auto !== null ? "automático" : null });
    }
    return out;
  }, [history, bi.auto, bi.month, bi.year, ind]);
  const max = Math.max(num(ind.goal), ...months.map((m) => m.value ?? 0), 1);
  const current = bi.resolve(ind);
  return (
    <Drawer wide title={ind.name} subtitle={`${ind.groupName}${ind.category ? ` · ${ind.category}` : ""} · ${bi.unit.name ?? "unidade da sessão"}`}
      onClose={onClose}
      footer={<div className="flex gap-2">
        <button className="btn-ghost" onClick={onEdit}><Pencil size={15} />Editar indicador</button>
        <button className="btn-primary flex-1" onClick={onLaunch}>Lançar valor de {monthLabel(bi.month, bi.year)}</button></div>}>
      <div className="grid grid-cols-3 gap-3">
        <Kpi label={`Valor ${monthLabel(bi.month, bi.year)}`} value={fmtValue(ind, current.value)} sub={current.origin ?? "sem valor no mês"} />
        <Kpi label="Meta" value={fmtValue(ind, num(ind.goal) || null)} sub={ind.maxGoal ? `máxima ${fmtValue(ind, num(ind.maxGoal))}` : undefined} />
        <Kpi label="Atingimento" value={current.pct === null ? "—" : `${Math.round(current.pct)}%`} sub={ind.lowerIsBetter ? "menor é melhor" : undefined} />
      </div>
      <div className="mt-4"><Bar pct={current.pct} /></div>
      <h3 className="section-title mt-7 mb-1">Histórico — últimos 12 meses</h3>
      <p className="text-xs text-slate-500 mb-3">Barras da unidade da sessão ({bi.unit.name ?? "—"}). A linha da meta é {fmtValue(ind, num(ind.goal) || null)}.
        Valores de outra unidade aparecem ao trocar a unidade no topo.</p>
      {history === null ? <Loading label="Carregando histórico" /> : (
        <>
          <div className="flex items-end gap-2 h-44 border-b border-slate-200 pb-0" role="img"
            aria-label={`Histórico de ${ind.name}: ${months.map((m) => `${monthLabel(m.month, m.year)} ${fmtValue(ind, m.value)}`).join(", ")}`}>
            {months.map((m) => (
              <div key={`${m.year}-${m.month}`} className="flex-1 flex flex-col items-center justify-end h-full min-w-0"
                title={`${monthLabel(m.month, m.year)}: ${fmtValue(ind, m.value)}${m.origin ? ` (${m.origin})` : ""}`}>
                <span className="text-[10px] text-slate-500 tabular-nums truncate w-full text-center">{m.value === null ? "" : fmtValue(ind, m.value)}</span>
                <span className="w-full max-w-10 rounded-t-md mt-1"
                  style={{ height: `${Math.max(2, ((m.value ?? 0) / max) * 72)}%`, background: m.value === null ? "#e2e8f0" : (pctOfGoal(ind, m.value) ?? 0) >= 100 ? "#059669" : "#2563eb" }} />
                <span className="text-[10px] text-slate-400 mt-1.5">{String(m.month).padStart(2, "0")}/{String(m.year).slice(2)}</span>
              </div>
            ))}
          </div>
          <div className="table-wrap mt-5">
            <table className="data-table">
              <thead><tr><th>Mês</th><th>Valor</th><th>Meta</th><th>% da meta</th><th>Origem</th></tr></thead>
              <tbody>
                {[...months].reverse().map((m) => (
                  <tr key={`${m.year}-${m.month}`}>
                    <td>{monthLabel(m.month, m.year)}</td><td>{fmtValue(ind, m.value)}</td>
                    <td>{fmtValue(ind, num(ind.goal) || null)}</td>
                    <td>{pctLabel(pctOfGoal(ind, m.value))}</td><td>{m.origin ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Drawer>
  );
}

/* ---------- Bloco Indicadores ---------- */
function Indicadores({ bi, monthIso, setMonthIso }: { bi: Bi; monthIso: string; setMonthIso: (v: string) => void }) {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const [category, setCategory] = useState("");
  const [detail, setDetail] = useState<Indicator | null>(null);
  const [launch, setLaunch] = useState<Indicator | null>(null);
  const [form, setForm] = useState<Indicator | "new" | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const inds = bi.indicators ?? [];
  const groups = [...new Set(inds.map((i) => i.groupName))].sort();
  const categories = [...new Set(inds.map((i) => str(i.category)).filter(Boolean))].sort();
  const norm = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const filtered = inds.filter((i) =>
    (!group || i.groupName === group) && (!category || str(i.category) === category) &&
    (!search || norm(`${i.name} ${i.groupName} ${str(i.category)}`).includes(norm(search))));
  const byGroup = groups.map((g) => ({ g, items: filtered.filter((i) => i.groupName === g) })).filter((x) => x.items.length);
  const withValue = filtered.filter((i) => bi.resolve(i).value !== null).length;
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5 no-print">
        <Campo label="Mês"><MonthInput label="Mês dos indicadores" value={monthIso} onChange={(v) => v && setMonthIso(v)} /></Campo>
        <Campo label="Grupo">
          <SelectBusca className="input-box !w-52" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">Todos os grupos</option>{groups.map((g) => <option key={g}>{g}</option>)}
          </SelectBusca>
        </Campo>
        <Campo label="Categoria">
          <SelectBusca className="input-box !w-52" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Todas as categorias</option>{categories.map((c) => <option key={c}>{c}</option>)}
          </SelectBusca>
        </Campo>
        <Campo label="Buscar" className="flex-1 min-w-44">
          <span className="relative block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input className="input-box !pl-9" placeholder="Nome do indicador…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </span>
        </Campo>
        <PrintButton sheetRef={sheetRef} title={`BI Indicadores ${monthLabel(bi.month, bi.year)}`} />
        <button className="btn-primary" onClick={() => setForm("new")}><Plus size={16} />Novo indicador</button>
      </div>
      <div ref={sheetRef} className="print-area">
        <SheetHeader title={`Indicadores ${monthLabel(bi.month, bi.year)}`} sub={bi.unit.name ?? ""} />
        <p className="text-sm text-slate-500 mb-4">{filtered.length} indicador(es) · {withValue} com valor em {monthLabel(bi.month, bi.year)} · {bi.unit.name ?? "unidade da sessão"}.
          Valor <b>automático</b> é calculado do ERP; <b>lançado</b> é o valor manual do mês.</p>
        {filtered.length === 0 ? <Empty>Nenhum indicador com esses filtros. Crie um em “Novo indicador” ou limpe grupo/categoria/busca.</Empty> :
          byGroup.map(({ g, items }) => (
            <section key={g} className="mb-7">
              <h3 className="section-title mb-3">{g}</h3>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {items.map((ind) => {
                  const r = bi.resolve(ind);
                  return (
                    <div key={ind.id} className="card card-hover p-4 text-left">
                      <button className="block w-full text-left" onClick={() => setDetail(ind)} aria-label={`Detalhe de ${ind.name}`}>
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-medium text-slate-800 leading-snug">{ind.name}</span>
                          <span className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full ${r.origin === "automático" ? "bg-emerald-50 text-emerald-700" : r.origin === "lançado" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-500"}`}>
                            {r.origin ?? "sem valor"}
                          </span>
                        </span>
                        <span className="block kpi-value mt-2">{fmtValue(ind, r.value)}</span>
                        <span className="block text-xs text-slate-500 mt-0.5">Meta {fmtValue(ind, num(ind.goal) || null)} · {pctLabel(r.pct)}{ind.category ? ` · ${ind.category}` : ""}</span>
                        <span className="block mt-3"><Bar pct={r.pct} /></span>
                      </button>
                      <button className="btn-ghost mt-3 !h-9 text-sm no-print" onClick={() => setLaunch(ind)}>
                        <Pencil size={14} />{r.row ? "Editar valor do mês" : "Lançar valor"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
      </div>
      {detail && <IndicadorDetalhe ind={detail} bi={bi} onClose={() => setDetail(null)}
        onLaunch={() => { setLaunch(detail); setDetail(null); }} onEdit={() => { setForm(detail); setDetail(null); }} />}
      {launch && <LancarValor ind={launch} bi={bi} onClose={() => setLaunch(null)} />}
      {form && <IndicadorForm ind={form === "new" ? null : form} bi={bi} onClose={() => setForm(null)} />}
    </div>
  );
}

/* ---------- Painel Supervisora ---------- */
function PainelSupervisora({ bi, monthIso, setMonthIso }: { bi: Bi; monthIso: string; setMonthIso: (v: string) => void }) {
  const auto = bi.auto;
  if (!auto) return <Loading />;
  const today = todayISO();
  const apptsToday = auto.appointments.filter((a) => str(a.date).slice(0, 10) === today)
    .sort((a, b) => str(a.time).localeCompare(str(b.time)));
  const apptsMonth = auto.appointments.filter((a) => inMonth(a.date, bi.month, bi.year));
  const paid = (kind: string) => auto.txs.filter((t) => str(t.kind) === kind && str(t.status) === "Pago" && inMonth(t.paidDate ?? t.dueDate ?? t.createdAt, bi.month, bi.year));
  const receita = paid("Receita").reduce((s, t) => s + num(t.amount), 0);
  const despesa = paid("Despesa").reduce((s, t) => s + num(t.amount), 0);
  const leadsMonth = auto.leads.filter((l) => inMonth(l.createdAt, bi.month, bi.year));
  const aberto = auto.installments.filter((i) => str(i.kind) === "Receber" && !["Pago", "Cancelado"].includes(str(i.status)));
  const clientNames = new Map(auto.clients.map((c) => [c.id, str(c.name)]));
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5">
        <Campo label="Mês"><MonthInput label="Mês do painel" value={monthIso} onChange={(v) => v && setMonthIso(v)} /></Campo>
        <p className="text-sm text-slate-500 pb-2">{bi.unit.name ?? "Unidade da sessão"} · calculado dos dados do ERP, sem lançamento manual.</p>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <Kpi label="Pacientes de hoje" value={apptsToday.length} sub={`${apptsToday.filter((a) => str(a.status) === "Atendido").length} atendido(s) · ${apptsToday.filter((a) => str(a.status) === "Faltou").length} falta(s)`} />
        <Kpi label={`Agendamentos em ${monthLabel(bi.month, bi.year)}`} value={apptsMonth.length} sub={`${apptsMonth.filter((a) => str(a.status) === "Atendido").length} atendidos no mês`} />
        <Kpi label="Leads no mês" value={leadsMonth.length} sub={`${auto.leads.filter((l) => str(l.status) === "Convertido").length} convertido(s) no total`} />
        <Kpi label="Novos clientes no mês" value={auto.clients.filter((c) => inMonth(c.createdAt, bi.month, bi.year)).length} sub={`${auto.clients.length} cliente(s) cadastrado(s)`} />
        <Kpi label="Receita paga no mês" value={brl(receita)} sub={`${paid("Receita").length} recebimento(s)`} />
        <Kpi label="Despesa paga no mês" value={brl(despesa)} sub={`Resultado do mês: ${brl(receita - despesa)}`} />
        <Kpi label="A receber em aberto" value={brl(aberto.reduce((s, i) => s + num(i.remainingValue), 0))} sub={`${aberto.length} parcela(s)`} />
        <Kpi label="Faltas no mês" value={apptsMonth.filter((a) => str(a.status) === "Faltou").length}
          sub={apptsMonth.length ? `${Math.round((apptsMonth.filter((a) => str(a.status) === "Faltou").length / apptsMonth.length) * 100)}% dos agendamentos` : "sem agendamentos no mês"} />
      </div>
      <h3 className="section-title mt-7 mb-3">Agenda de hoje ({fmtDate(today)})</h3>
      {apptsToday.length === 0 ? <Empty>Nenhum agendamento para hoje nesta unidade.</Empty> : (
        <div className="table-wrap"><table className="data-table min-w-[640px]">
          <thead><tr><th>Hora</th><th>Paciente</th><th>Procedimento</th><th>Status</th></tr></thead>
          <tbody>{apptsToday.map((a) => (
            <tr key={a.id}><td className="tabular-nums">{str(a.time)}</td>
              <td>{clientNames.get(str(a.clientId)) || "Paciente sem cadastro vinculado"}</td>
              <td>{str(a.procedureName) || str(a.specialty) || "—"}</td><td>{str(a.status)}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  );
}

/* ---------- Mapa Estratégico + Campeonatos ---------- */
function groupSummary(bi: Bi) {
  const groups = [...new Set((bi.indicators ?? []).map((i) => i.groupName))];
  return groups.map((g) => {
    const items = (bi.indicators ?? []).filter((i) => i.groupName === g);
    const pcts = items.map((i) => bi.resolve(i).pct).filter((p): p is number => p !== null);
    return { g, total: items.length, comValor: pcts.length, avg: pcts.length ? pcts.reduce((s, p) => s + p, 0) / pcts.length : null };
  }).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
}

function MapaEstrategico({ bi, monthIso, setMonthIso }: { bi: Bi; monthIso: string; setMonthIso: (v: string) => void }) {
  const rows = groupSummary(bi);
  const sheetRef = useRef<HTMLDivElement>(null);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5 no-print">
        <Campo label="Mês"><MonthInput label="Mês do mapa" value={monthIso} onChange={(v) => v && setMonthIso(v)} /></Campo>
        <PrintButton sheetRef={sheetRef} title={`Mapa Estratégico ${monthLabel(bi.month, bi.year)}`} />
      </div>
      <div ref={sheetRef} className="print-area">
        <SheetHeader title={`Mapa Estratégico ${monthLabel(bi.month, bi.year)}`} sub={bi.unit.name ?? ""} />
        <p className="text-sm text-slate-500 mb-4">Cada grupo resume a <b>média do % da meta</b> dos seus indicadores com valor no mês — sem somar reais com percentuais.</p>
        {rows.length === 0 ? <Empty>Nenhum indicador cadastrado ainda.</Empty> : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {rows.map((r) => (
              <div key={r.g} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium text-slate-800">{r.g}</span>
                  <span className="kpi-value !text-xl">{r.avg === null ? "—" : `${Math.round(r.avg)}%`}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{r.comValor} de {r.total} indicador(es) com valor em {monthLabel(bi.month, bi.year)}</p>
                <div className="mt-3"><Bar pct={r.avg} /></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Campeonatos({ bi, monthIso, setMonthIso }: { bi: Bi; monthIso: string; setMonthIso: (v: string) => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const inds = bi.indicators ?? [];
  // Ranking completo: valores lançados de todas as unidades visíveis
  // (allUnits=1), não só os da unidade da sessão.
  const [allValues, setAllValues] = useState<BiValue[] | null>(null);
  const [rankError, setRankError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setAllValues(null); setRankError(null);
    fetchAll<BiValue>("biValues", { month: String(bi.month), year: String(bi.year), allUnits: "1" })
      .then((rows) => { if (alive) setAllValues(rows); })
      .catch((e) => { if (alive) setRankError(e instanceof Error ? e.message : "Não foi possível carregar o ranking das unidades."); });
    return () => { alive = false; };
  }, [bi.month, bi.year]);
  const indById = new Map(inds.map((i) => [i.id, i]));
  const ranking = bi.units.map((u) => {
    const pcts = (allValues ?? [])
      .filter((v) => v.unitId === u.id)
      .map((v) => { const ind = indById.get(v.indicatorId); return ind ? pctOfGoal(ind, num(v.value)) : null; })
      .filter((x): x is number => x !== null);
    return {
      id: u.id, name: str(u.name), session: u.id === bi.unit.id,
      comValor: pcts.length, total: inds.length,
      avg: pcts.length ? pcts.reduce((sum, x) => sum + x, 0) / pcts.length : null,
    };
  }).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1) || b.comValor - a.comValor || a.name.localeCompare(b.name));
  const top = inds.map((i) => ({ ind: i, r: bi.resolve(i) })).filter((x) => x.r.pct !== null)
    .sort((a, b) => (b.r.pct ?? 0) - (a.r.pct ?? 0)).slice(0, 10);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5 no-print">
        <Campo label="Mês"><MonthInput label="Mês do campeonato" value={monthIso} onChange={(v) => v && setMonthIso(v)} /></Campo>
        <PrintButton sheetRef={sheetRef} title={`Campeonatos ${monthLabel(bi.month, bi.year)}`} />
      </div>
      <div ref={sheetRef} className="print-area">
        <SheetHeader title={`Campeonatos ${monthLabel(bi.month, bi.year)}`} sub="Todas as unidades" />
        <p className="text-sm text-slate-500 mb-4">Ranking de <b>todas as unidades</b> pela <b>média do % da meta</b> dos valores lançados no mês (unidades de medida diferentes nunca são somadas).</p>
        {rankError ? <LoadError>{rankError}</LoadError>
          : allValues === null ? <Loading label="Carregando ranking das unidades" />
          : ranking.length === 0 ? <Empty>Nenhuma unidade visível para montar o ranking.</Empty>
          : (
        <div className="table-wrap"><table className="data-table min-w-[560px]">
          <thead><tr><th>#</th><th>Unidade</th><th>% médio da meta</th><th>Indicadores com valor</th></tr></thead>
          <tbody>
            {ranking.map((r, i) => (
              <tr key={r.id}>
                <td>{r.avg === null ? "—" : i === 0
                  ? <span className="inline-flex items-center gap-1 font-semibold text-amber-600"><Trophy size={15} />1</span>
                  : i + 1}</td>
                <td className="font-medium">{r.name}{r.session && <span className="text-xs text-slate-400"> (sessão atual)</span>}</td>
                <td>{r.avg === null ? "sem valor lançado no mês" : `${Math.round(r.avg)}%`}</td>
                <td>{r.comValor} de {r.total}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        )}
        <h3 className="section-title mt-7 mb-3">Indicadores mais perto da meta — {bi.unit.name ?? "unidade atual"}</h3>
        {top.length === 0 ? <Empty>Nenhum indicador com valor em {monthLabel(bi.month, bi.year)} ainda. Lance valores ou ligue uma fonte automática em Indicadores.</Empty> : (
          <div className="table-wrap"><table className="data-table min-w-[640px]">
            <thead><tr><th>#</th><th>Indicador</th><th>Grupo</th><th>Valor</th><th>Meta</th><th>% da meta</th></tr></thead>
            <tbody>{top.map(({ ind, r }, i) => (
              <tr key={ind.id}><td>{i + 1}</td><td className="font-medium">{ind.name}</td><td>{ind.groupName}</td>
                <td>{fmtValue(ind, r.value)}</td><td>{fmtValue(ind, num(ind.goal) || null)}</td><td>{pctLabel(r.pct)}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

function BiPage() {
  const [active, setActive] = usePageParam("sub", [...BI_BLOCKS]);
  const [monthIso, setMonthIso] = useState(thisMonthISO());
  const bi = useBi(monthIso);
  return (
    <div>
      <SectionHeader title="BI" subtitle="Indicadores da unidade, com meta e valor do mês" icon={<ModuleIcon slug="bi" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {bi.error ? <LoadError>{bi.error}</LoadError>
            : !bi.indicators ? <Loading label="Carregando BI" />
            : active === "Painel Supervisora" ? <PainelSupervisora bi={bi} monthIso={monthIso} setMonthIso={setMonthIso} />
            : active === "Mapa Estratégico" ? <MapaEstrategico bi={bi} monthIso={monthIso} setMonthIso={setMonthIso} />
            : active === "Campeonatos" ? <Campeonatos bi={bi} monthIso={monthIso} setMonthIso={setMonthIso} />
            : <Indicadores bi={bi} monthIso={monthIso} setMonthIso={setMonthIso} />}
        </InlineBlock>
      ) : (
        <><BlockHub blocks={[...BI_BLOCKS]} onSelect={setActive} /><VoltarButton /></>
      )}
    </div>
  );
}

export default function BiPageWrapper() {
  return <Suspense><BiPage /></Suspense>;
}
