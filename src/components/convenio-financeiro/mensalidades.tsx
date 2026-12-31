"use client";
import { useState } from "react";
import { CalendarPlus, Pencil, Plus, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import { brl, fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
  act, addMonthsISO, create, currentMonth, fetchAll, inMonth, monthLabel, norm, num,
  remove, update, type Agreement, type Installment,
} from "./api";
import {
  ClientField, DateField, EmptyNote, ErrorBox, Loading, MoneyField, MonthFilter,
  SelectField, StatusPill, TextField, moneyInput, moneyValue, useLoad,
} from "./ui";

/**
 * Assinantes de mensalidade (agreements de um bloco: cliente + valor
 * mensal + dia de vencimento) e o botão "Gerar mês", que cria a parcela
 * de mensalidade de cada assinante ativo na competência escolhida,
 * sem duplicar quem já tem parcela naquele mês.
 */
export function GerarMesButton({ assinantesScope, installmentScope, agreementName, descriptionPrefix, onDone }: {
  assinantesScope: string;
  installmentScope: string;
  agreementName: string;
  descriptionPrefix: string;
  onDone: () => Promise<void> | void;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth());
  const [saving, setSaving] = useState(false);

  async function gerar() {
    if (!month) return toast("Informe o mês (mm/aaaa).", "err");
    setSaving(true);
    const ok = await act(async () => {
      const [assinantes, parcelas] = await Promise.all([
        fetchAll<Agreement>("agreements", { scope: assinantesScope }),
        fetchAll<Installment>("installments", { scope: installmentScope }),
      ]);
      const ativos = assinantes.filter((a) => a.status !== "Inativo" && a.clientName && num(a.value) > 0);
      if (!ativos.length) throw new Error("Nenhum assinante ativo com cliente e valor. Cadastre os assinantes primeiro.");
      let criadas = 0;
      for (const a of ativos) {
        const desc = `${descriptionPrefix} ${monthLabel(month)}`;
        const jaTem = parcelas.some((p) =>
          norm(p.clientName) === norm(a.clientName) &&
          norm(p.description).startsWith(norm(descriptionPrefix)) &&
          inMonth(p.dueDate, month));
        if (jaTem) continue;
        const dia = a.dueDate ? String(a.dueDate).slice(8, 10) : "10";
        await create("installments", {
          description: desc,
          totalValue: num(a.value),
          remainingValue: num(a.value),
          dueDate: addMonthsISO(`${month}-${dia}`, 0),
          status: "Pendente",
          kind: "Receber",
          clientName: a.clientName,
          agreementName,
          sourceBlock: installmentScope,
        });
        criadas++;
      }
      if (!criadas) throw new Error(`As mensalidades de ${monthLabel(month)} já foram geradas para todos os assinantes ativos.`);
      return criadas;
    }, `Mensalidades de ${monthLabel(month)} geradas.`);
    setSaving(false);
    if (ok) { setOpen(false); await onDone(); }
  }

  return (
    <>
      <button className="btn-ghost" onClick={() => setOpen(true)}>
        <CalendarPlus size={15} />Gerar mês
      </button>
      {open && (
        <Drawer title="Gerar mensalidades do mês"
          subtitle="Uma parcela por assinante ativo, sem duplicar o mês"
          onClose={() => setOpen(false)}
          footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setOpen(false)}>Cancelar</button>
            <button className="btn-primary flex-1" disabled={saving} onClick={gerar}>Gerar</button></div>}>
          <div className="space-y-4">
            <MonthFilter label="Competência" value={month} onChange={setMonth} />
            <p className="text-sm text-slate-600">
              Cria a parcela “{descriptionPrefix} {monthLabel(month || currentMonth())}” para cada assinante
              ativo, no valor e dia de vencimento do cadastro dele. Quem já tem parcela no mês é pulado.
            </p>
          </div>
        </Drawer>
      )}
    </>
  );
}

/** Cadastro de assinantes/contratos de mensalidade com campos próprios. */
export function AssinantesPanel({ scope, title, nameLabel = "Contrato", defaultName, emptyNote }: {
  scope: string;
  title: string;
  nameLabel?: string;
  defaultName: string;
  emptyNote: React.ReactNode;
}) {
  const { data, loading, error, reload } = useLoad(
    () => fetchAll<Agreement>("agreements", { scope }), [scope]);
  const [editing, setEditing] = useState<Agreement | "new" | null>(null);
  const [deleting, setDeleting] = useState<Agreement | null>(null);
  const rows = (data || []).slice().sort((a, b) => String(a.clientName || a.name).localeCompare(String(b.clientName || b.name)));

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <button className="btn-ghost" onClick={() => setEditing("new")}><Plus size={15} />Novo assinante</button>
      </div>
      {rows.length === 0 ? <EmptyNote>{emptyNote}</EmptyNote> : (
        <div className="table-wrap">
          <table className="data-table min-w-[720px]">
            <thead><tr>
              <th>Cliente</th><th>{nameLabel}</th><th>Valor mensal</th><th>Vencimento</th><th>Status</th><th>Observações</th><th aria-label="Ações" />
            </tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="font-medium text-slate-900">{a.clientName || "—"}</td>
                  <td>{a.name}</td>
                  <td className="tabular-nums">{brl(num(a.value))}</td>
                  <td>{a.dueDate ? `dia ${String(a.dueDate).slice(8, 10)}` : "—"}</td>
                  <td><StatusPill status={a.status} /></td>
                  <td className="text-slate-500">{a.notes || "—"}</td>
                  <td><span className="flex gap-1 justify-end">
                    <button className="btn-icon btn-icon-sm" title="Editar" aria-label="Editar assinante"
                      onClick={() => setEditing(a)}><Pencil size={15} /></button>
                    <button className="btn-icon btn-icon-sm" title="Excluir" aria-label="Excluir assinante"
                      onClick={() => setDeleting(a)}><Trash2 size={15} /></button>
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <AssinanteForm row={editing === "new" ? null : editing} scope={scope} defaultName={defaultName}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
      {deleting && (
        <ConfirmDialog title="Excluir assinante"
          message={`Excluir o cadastro de ${deleting.clientName || deleting.name}? As parcelas já geradas continuam existindo.`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            if (await act(() => remove("agreements", deleting.id), "Assinante excluído.")) {
              setDeleting(null); reload();
            }
          }} />
      )}
    </div>
  );
}

function AssinanteForm({ row, scope, defaultName, onClose, onSaved }: {
  row: Agreement | null; scope: string; defaultName: string;
  onClose: () => void; onSaved: () => void;
}) {
  const [clientName, setClientName] = useState(row?.clientName || "");
  const [name, setName] = useState(row?.name || defaultName);
  const [value, setValue] = useState(row ? moneyInput(row.value) : "");
  const [dueDate, setDueDate] = useState(String(row?.dueDate || "").slice(0, 10));
  const [status, setStatus] = useState(row?.status || "Ativo");
  const [notes, setNotes] = useState(row?.notes || "");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!clientName.trim()) return toast("Selecione o cliente.", "err");
    if (moneyValue(value) <= 0) return toast("Informe o valor mensal.", "err");
    setSaving(true);
    const body: Record<string, unknown> = {
      name: name.trim() || defaultName, kind: "C", status,
      clientName: clientName.trim(), value: moneyValue(value),
      ...(dueDate ? { dueDate } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(!row ? { sourceBlock: scope } : {}),
    };
    const ok = await act(
      () => (row ? update("agreements", row.id, body) : create("agreements", body)),
      row ? "Assinante atualizado." : "Assinante cadastrado."
    );
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <Drawer title={row ? "Editar assinante" : "Novo assinante"} onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <ClientField value={clientName} onChange={setClientName} required />
        <TextField label="Contrato" value={name} onChange={setName} />
        <div className="grid grid-cols-2 gap-3">
          <MoneyField label="Valor mensal" value={value} onChange={setValue} required />
          <SelectField label="Status" value={status} onChange={setStatus} options={["Ativo", "Inativo"]} required />
        </div>
        <DateField label="Vencimento (vale o dia)" value={dueDate} onChange={setDueDate} />
        <TextField label="Observações" value={notes} onChange={setNotes} />
        {row?.paidDate && <p className="text-xs text-slate-500">Último pagamento registrado: {fmtDate(row.paidDate)}</p>}
      </div>
    </Drawer>
  );
}
