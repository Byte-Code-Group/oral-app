"use client";
import { useMemo, useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import CrudTable from "@/components/CrudTable";
import DateInput from "@/components/DateInput";
import TimeInput from "@/components/TimeInput";
import MonthInput from "@/components/MonthInput";
import { APPOINTMENT_STATUSES } from "@/lib/options";
import { brl, fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { apiDelete, apiSave, num, run, str, type Row } from "./api";
import {
  Field, LoadingOrError, Note, PercentInput, Pick, TextInput,
  percentText, percentValue, rowOptions, useRows,
} from "./ui";

/**
 * Painel Comissões: por prestador, soma os atendimentos concluídos do mês
 * (preço do procedimento) e aplica o % editável. Gerar grava o lançamento
 * financeiro (despesa pendente) — o % fica registrado na descrição e volta
 * como padrão no mês seguinte.
 */
export function Commissions() {
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const professionals = useRows("professionals");
  const appointments = useRows("appointments");
  const procedures = useRows("procedures");
  const generated = useRows("financialTransactions", { scope: "painel-comissoes" });
  const [percents, setPercents] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  const priceByName = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of procedures.rows) {
      const name = str(p.name);
      // A tabela principal (procedimentos genéricos / antigos) manda no preço.
      if (!map.has(name) || !str(p.sourceBlock) || str(p.sourceBlock) === "procedimentos-genericos") {
        map.set(name, num(p.price));
      }
    }
    return map;
  }, [procedures.rows]);

  const lastPercent = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of generated.rows) {
      const m = str(t.description).match(/Comissão ([\d.,]+)%/);
      if (m && !map.has(str(t.payerPayee))) map.set(str(t.payerPayee), m[1]);
    }
    return map;
  }, [generated.rows]);

  const rows = professionals.rows.map((prof) => {
    const done = appointments.rows.filter((a) =>
      str(a.professionalId) === prof.id
      && str(a.date).startsWith(month)
      && ["Atendido", "Atendido/Não Confirmado"].includes(str(a.status)));
    const base = done.reduce((s, a) => s + (priceByName.get(str(a.procedureName)) ?? 0), 0);
    const pctText = percents[prof.id] ?? lastPercent.get(str(prof.name)) ?? "";
    const pct = percentValue(pctText) ?? 0;
    return { prof, count: done.length, base, pctText, commission: (base * pct) / 100 };
  });

  async function generate(row: (typeof rows)[number]) {
    const pct = percentValue(row.pctText);
    if (pct === null || pct <= 0) { toast(`Informe o % de comissão de ${str(row.prof.name)}.`, "err"); return; }
    if (row.commission <= 0) { toast("Sem atendimentos concluídos neste mês — comissão zerada não gera lançamento.", "err"); return; }
    const [y, m] = month.split("-").map(Number);
    const due = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    setBusy(row.prof.id);
    const ok = await run(async () => {
      await apiSave("financialTransactions", {
        kind: "Despesa",
        description: `Comissão ${percentText(pct)}% · ${str(row.prof.name)} · ${String(m).padStart(2, "0")}/${y} (${row.count} atendimentos)`,
        amount: Math.round(row.commission * 100) / 100,
        status: "Pendente", payerPayee: str(row.prof.name),
        dueDate: due, category: "Comissão", sourceBlock: "painel-comissoes",
      });
    }, `Comissão de ${str(row.prof.name)} lançada no Financeiro.`);
    setBusy(null);
    if (ok) { generated.reload(); setRefresh((r) => r + 1); }
  }

  const loading = professionals.loading || appointments.loading || procedures.loading;
  const error = professionals.error || appointments.error || procedures.error;

  return (
    <div>
      <Note>
        Base = atendimentos <strong>Atendido</strong> do mês × preço do procedimento. Informe o % de cada
        prestador e gere: vira despesa pendente no Financeiro, com vencimento no fim do mês.
      </Note>
      <div className="max-w-xs mb-4">
        <Field label="Mês">
          <span className="block mt-1.5"><MonthInput value={month} onChange={setMonth} label="Mês da comissão" /></span>
        </Field>
      </div>
      <LoadingOrError loading={loading} error={error} reload={() => { professionals.reload(); appointments.reload(); procedures.reload(); }} />
      {!loading && !error && (
        rows.length === 0
          ? <p className="empty-state">Nenhum prestador cadastrado nesta unidade.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[720px]">
              <thead><tr><th>Prestador</th><th>Atendimentos concluídos</th><th>Base do mês</th><th>Comissão %</th><th>Valor</th><th>Ações</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.prof.id}>
                    <td className="font-medium">{str(r.prof.name)}</td>
                    <td>{r.count}</td>
                    <td>{brl(r.base)}</td>
                    <td className="w-32">
                      <PercentInput value={r.pctText} onChange={(v) => setPercents({ ...percents, [r.prof.id]: v })} />
                    </td>
                    <td className="font-semibold">{brl(r.commission)}</td>
                    <td>
                      <button className="btn-ghost btn-icon-sm" disabled={busy === r.prof.id} onClick={() => generate(r)}>
                        {busy === r.prof.id ? "Gerando..." : "Gerar lançamento"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      <h3 className="font-semibold text-slate-800 mt-8 mb-3">Comissões lançadas</h3>
      <CrudTable
        model="financialTransactions"
        scopeFilter="painel-comissoes"
        refreshKey={refresh}
        createLabel="Novo lançamento manual"
        columns={[
          { key: "description", label: "Descrição" },
          { key: "payerPayee", label: "Prestador" },
          { key: "amount", label: "Valor" },
          { key: "dueDate", label: "Vencimento" },
          { key: "status", label: "Status" },
        ]}
        fields={[
          { key: "description", label: "Descrição" },
          { key: "kind", label: "Tipo" },
          { key: "payerPayee", label: "Prestador" },
          { key: "amount", label: "Valor", type: "number" },
          { key: "dueDate", label: "Vencimento", type: "date" },
          { key: "status", label: "Status" },
        ]}
        fieldDefaults={{ kind: "Despesa", status: "Pendente", amount: "R$ 0,00" }}
      />
    </div>
  );
}

/** Cadeiras com horário de funcionamento (schedule em texto, ex.: seg–sex 08:00–18:00). */
export function Chairs() {
  return (
    <div>
      <Note>Cadeiras da unidade e o horário de funcionamento de cada uma — a Agenda usa esta lista.</Note>
      <CrudTable
        model="chairs"
        createLabel="Nova cadeira"
        columns={[{ key: "name", label: "Cadeira" }, { key: "schedule", label: "Horário de funcionamento" }]}
        fields={[
          { key: "name", label: "Nome da cadeira" },
          { key: "schedule", label: "Horário de funcionamento", options: [
            "Seg–Sex 08:00–18:00", "Seg–Sex 08:00–12:00", "Seg–Sex 13:00–18:00",
            "Seg–Sáb 08:00–18:00", "Seg–Sáb 08:00–12:00",
          ], allowCustom: true },
        ]}
        fieldDefaults={{ schedule: "Seg–Sex 08:00–18:00" }}
      />
    </div>
  );
}

/**
 * Configurações > Agenda: gestão dos agendamentos com cliente, prestador e
 * cadeira reais (seletores) — nada de agendamento órfão sem dono.
 */
export function AgendaConfig() {
  const appointments = useRows("appointments");
  const clients = useRows("clients");
  const professionals = useRows("professionals");
  const chairs = useRows("chairs");
  const procedures = useRows("procedures", { scope: "procedimentos-genericos" });
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  const clientName = (id: unknown) => str(clients.rows.find((c) => c.id === str(id))?.name) || "—";
  const profName = (id: unknown) => str(professionals.rows.find((p) => p.id === str(id))?.name) || "—";
  const rows = appointments.rows
    .filter((a) => !q || `${clientName(a.clientId)} ${profName(a.professionalId)} ${str(a.procedureName)}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => `${str(b.date)}${str(b.time)}`.localeCompare(`${str(a.date)}${str(a.time)}`));

  return (
    <div>
      <Note>
        Todos os agendamentos da unidade com cliente, prestador e cadeira. Para a agenda do dia a dia,
        use o módulo Agenda; aqui é a gestão/correção dos registros.
      </Note>
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">
        <input className="input-box max-w-sm" placeholder="Buscar por cliente, prestador ou procedimento..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Plus size={16} />Novo agendamento</button>
      </div>
      <LoadingOrError loading={appointments.loading} error={appointments.error} reload={appointments.reload} />
      {!appointments.loading && !appointments.error && (
        rows.length === 0
          ? <p className="empty-state">Nenhum agendamento encontrado.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[760px]">
              <thead><tr><th>Data</th><th>Hora</th><th>Cliente</th><th>Prestador</th><th>Cadeira</th><th>Procedimento</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {rows.slice(0, 200).map((a) => (
                  <tr key={a.id}>
                    <td>{fmtDate(str(a.date))}</td>
                    <td>{str(a.time)}</td>
                    <td className="font-medium">{clientName(a.clientId)}</td>
                    <td>{profName(a.professionalId)}</td>
                    <td>{str(a.chairName) || "—"}</td>
                    <td>{str(a.procedureName) || "—"}</td>
                    <td>{str(a.status)}</td>
                    <td>
                      <span className="flex gap-1">
                        <button title="Editar agendamento" aria-label="Editar agendamento" className="btn-icon btn-icon-sm" onClick={() => setForm(a)}><Pencil size={15} /></button>
                        <button title="Excluir agendamento" aria-label="Excluir agendamento" className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(a)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {rows.length > 200 && <p className="text-sm text-slate-500 mt-3">Mostrando os 200 mais recentes — refine a busca para achar os demais.</p>}
      {form && (
        <AppointmentForm row={form} clients={clients.rows} professionals={professionals.rows}
          chairs={chairs.rows} procedures={procedures.rows}
          onClose={() => setForm(null)} onDone={() => { setForm(null); appointments.reload(); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este agendamento?"
          message={`${clientName(confirmDelete.clientId)} · ${fmtDate(str(confirmDelete.date))} às ${str(confirmDelete.time)}.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("appointments", confirmDelete.id), "Agendamento excluído.");
            setConfirmDelete(null);
            if (ok) appointments.reload();
          }} />
      )}
    </div>
  );
}

function AppointmentForm({ row, clients, professionals, chairs, procedures, onClose, onDone }: {
  row: Row; clients: Row[]; professionals: Row[]; chairs: Row[]; procedures: Row[];
  onClose: () => void; onDone: () => void;
}) {
  const [date, setDate] = useState(str(row.date).slice(0, 10));
  const [time, setTime] = useState(str(row.time));
  const [clientId, setClientId] = useState(str(row.clientId));
  const [professionalId, setProfessionalId] = useState(str(row.professionalId));
  const [chairName, setChairName] = useState(str(row.chairName));
  const [procedureName, setProcedureName] = useState(str(row.procedureName));
  const [status, setStatus] = useState(str(row.status) || "Agendado");
  const [duration, setDuration] = useState(str(row.durationMin) || "30");
  const [notes, setNotes] = useState(str(row.notes));
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId) { toast("Selecione o cliente.", "err"); return; }
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("appointments", {
        date, time, clientId,
        professionalId: professionalId || null,
        chairName: chairName || null,
        procedureName: procedureName || null,
        status, durationMin: Number(duration) || 30, notes: notes || null,
      }, row.id || undefined);
    }, row.id ? "Agendamento atualizado." : "Agendamento criado.");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <Drawer title={row.id ? "Editar agendamento" : "Novo agendamento"} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="agendamento-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="agendamento-form" onSubmit={save} className="space-y-4">
        <Field label="Cliente" required>
          <Pick label="Cliente" value={clientId} onChange={setClientId} required
            options={rowOptions(clients, "id", "phone")} placeholder="Buscar cliente..." />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data" required>
            <DateInput wrapClassName="mt-1.5" value={date} onChange={setDate} required label="Data" />
          </Field>
          <Field label="Hora (24h)" required>
            <TimeInput wrapClassName="mt-1.5" value={time} onChange={setTime} required label="Hora" />
          </Field>
        </div>
        <Field label="Prestador">
          <Pick label="Prestador" value={professionalId} onChange={setProfessionalId}
            options={rowOptions(professionals, "id", "cro")} placeholder="Buscar prestador..." />
        </Field>
        <Field label="Cadeira">
          <Pick label="Cadeira" value={chairName} onChange={setChairName}
            options={rowOptions(chairs, "name", "schedule")} placeholder="Buscar cadeira..." />
        </Field>
        <Field label="Procedimento">
          <Pick label="Procedimento" value={procedureName} onChange={setProcedureName} allowCustom
            options={rowOptions(procedures, "name", "category")} placeholder="Buscar procedimento..." />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Status" required>
            <Pick label="Status" value={status} onChange={setStatus} required
              options={APPOINTMENT_STATUSES.map((s) => ({ value: s, label: s }))} />
          </Field>
          <Field label="Duração (min)">
            <TextInput value={duration} onChange={(v) => setDuration(v.replace(/\D/g, ""))} />
          </Field>
        </div>
        <Field label="Observações">
          <textarea className="input-box mt-1.5" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Drawer>
  );
}
