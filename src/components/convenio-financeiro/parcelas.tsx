"use client";
import { useMemo, useState } from "react";
import { Check, Pencil, PhoneCall, Plus, Rows3, Trash2, Wallet } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/components/Pagination";
import { brl, fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
  act, baixarParcela, create, daysLate, fetchAll, gerarParcelas, isOpenInstallment,
  isOverdueInstallment, norm, num, pagarParcial, remove, today, update,
  type Account, type Installment,
} from "./api";
import {
  ClientField, DateField, EmptyNote, ErrorBox, Kpis, Loading, MoneyField,
  SelectField, StatusPill, TextField, moneyInput, moneyValue, useLoad,
} from "./ui";

/**
 * Painel operacional de parcelas: lista real com baixar, pagamento
 * parcial, gerar carnê (N parcelas mensais), editar e excluir.
 * Usado por CC Cliente/Prestador, Cobranças, mensalidades e Dentalvidas.
 */
export default function ParcelasPanel({
  scope, filter, party = "ambos", defaultKind = "Receber", agreementName,
  emptyNote, allowCreate = true, allowGenerate = true, cobrar = false,
  extraHeader, createLabel = "Nova Parcela",
}: {
  scope?: string;
  filter?: (i: Installment) => boolean;
  party?: "cliente" | "fornecedor" | "ambos";
  defaultKind?: "Receber" | "Pagar";
  agreementName?: string;
  emptyNote: React.ReactNode;
  allowCreate?: boolean;
  allowGenerate?: boolean;
  cobrar?: boolean;
  extraHeader?: (reload: () => Promise<void>) => React.ReactNode;
  createLabel?: string;
}) {
  const { data, loading, error, reload } = useLoad(async () => {
    const [installments, accounts] = await Promise.all([
      fetchAll<Installment>("installments", scope ? { scope } : {}),
      fetchAll<Account>("financialAccounts"),
    ]);
    return { installments, accounts };
  }, [scope]);
  const accounts = data?.accounts || [];
  const accountName = (id?: string | null) => accounts.find((a) => a.id === id)?.name;
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Installment | "new" | null>(null);
  const [generating, setGenerating] = useState(false);
  const [partial, setPartial] = useState<Installment | null>(null);
  const [baixando, setBaixando] = useState<Installment | null>(null);
  const [cobrando, setCobrando] = useState<Installment | null>(null);
  const [deleting, setDeleting] = useState<Installment | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const all = (data?.installments || []).filter((i) => !filter || filter(i));
    return all
      .filter((i) => !fStatus || (fStatus === "Vencido" ? isOverdueInstallment(i) || i.status === "Vencido" : i.status === fStatus))
      .filter((i) => !q || norm(`${i.description} ${i.clientName || ""} ${i.supplierName || ""} ${i.agreementName || ""} ${i.notes || ""} ${accountName(i.accountId) || ""}`).includes(norm(q)))
      .sort((a, b) => String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, q, fStatus]);
  const scoped = useMemo(() => (data?.installments || []).filter((i) => !filter || filter(i)), [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const abertas = scoped.filter(isOpenInstallment);
  const vencidas = scoped.filter(isOverdueInstallment);
  const perPage = 15;
  const pageRows = rows.slice((page - 1) * perPage, page * perPage);

  async function run(fn: () => Promise<unknown>, msg: string) {
    setBusy(true);
    const ok = await act(fn, msg);
    setBusy(false);
    if (ok) reload();
    return ok;
  }

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <Kpis items={[
        { label: "Em aberto", value: brl(abertas.reduce((s, i) => s + num(i.remainingValue), 0)), sub: `${abertas.length} parcela(s)` },
        { label: "Vencido", value: brl(vencidas.reduce((s, i) => s + num(i.remainingValue), 0)), sub: `${vencidas.length} parcela(s) em atraso`, danger: vencidas.length > 0 },
        { label: "Total listado", value: brl(rows.reduce((s, i) => s + num(i.totalValue), 0)), sub: `${rows.length} registro(s) no filtro` },
        { label: "Restante no filtro", value: brl(rows.reduce((s, i) => s + num(i.remainingValue), 0)) },
      ]} />
      <div className="flex flex-wrap gap-2 items-end mb-4">
        <div className="flex-1 min-w-[220px]">
          <TextField label="Buscar" value={q} placeholder="Descrição, cliente, fornecedor..."
            onChange={(v) => { setQ(v); setPage(1); }} />
        </div>
        <div className="w-44">
          <SelectField label="Status" value={fStatus} placeholder="Todos"
            options={["Pendente", "Pago", "Vencido", "Cancelado"]}
            onChange={(v) => { setFStatus(v); setPage(1); }} />
        </div>
        {extraHeader?.(reload)}
        {allowGenerate && (
          <button className="btn-ghost" onClick={() => setGenerating(true)}><Rows3 size={15} />Gerar parcelas</button>
        )}
        {allowCreate && (
          <button className="btn-primary" onClick={() => setEditing("new")}><Plus size={15} />{createLabel}</button>
        )}
      </div>

      {rows.length === 0 ? <EmptyNote>{emptyNote}</EmptyNote> : (
        <>
          <div className="table-wrap">
            <table className="data-table min-w-[820px]">
              <thead><tr>
                <th>Descrição</th><th>{party === "fornecedor" ? "Fornecedor" : "Cliente"}</th>
                {agreementName === undefined && <th>Convênio</th>}
                <th>Tipo</th><th>Vencimento</th><th>Valor</th><th>Restante</th><th>Status</th><th aria-label="Ações" />
              </tr></thead>
              <tbody>
                {pageRows.map((i) => {
                  const late = isOverdueInstallment(i) ? daysLate(i.dueDate) : 0;
                  return (
                    <tr key={i.id} className={late ? "bg-red-50/60" : undefined}>
                      <td>
                        <span className="font-medium text-slate-900">{i.description}</span>
                        {i.installmentNumber && i.totalInstallments
                          ? <span className="block text-xs text-slate-500">Parcela {i.installmentNumber}/{i.totalInstallments}</span> : null}
                        {accountName(i.accountId) && (
                          <span className="block text-xs text-slate-500">Conta: {accountName(i.accountId)}</span>
                        )}
                        {i.notes && (
                          <span className="block text-xs text-slate-500 whitespace-pre-line">{i.notes}</span>
                        )}
                      </td>
                      <td>{party === "fornecedor" ? i.supplierName || "—" : i.clientName || i.supplierName || "—"}</td>
                      {agreementName === undefined && <td>{i.agreementName || "—"}</td>}
                      <td>{i.kind}</td>
                      <td className={late ? "text-red-600 font-semibold" : undefined}>
                        {fmtDate(i.dueDate) || "—"}
                        {late > 0 && <span className="block text-xs">{late} dia(s) de atraso</span>}
                        {i.paidDate && <span className="block text-xs text-slate-500">Pago em {fmtDate(i.paidDate)}</span>}
                      </td>
                      <td className="tabular-nums">{brl(num(i.totalValue))}</td>
                      <td className="tabular-nums font-semibold">{brl(num(i.remainingValue))}</td>
                      <td><StatusPill status={late && i.status === "Pendente" ? "Vencido" : i.status} /></td>
                      <td>
                        <span className="flex gap-1 justify-end">
                          {isOpenInstallment(i) && (
                            <>
                              <button className="btn-icon btn-icon-sm" title="Baixar (marcar pago)" aria-label="Baixar parcela"
                                disabled={busy} onClick={() => setBaixando(i)}>
                                <Check size={15} />
                              </button>
                              <button className="btn-icon btn-icon-sm" title="Pagamento parcial" aria-label="Pagamento parcial"
                                disabled={busy} onClick={() => setPartial(i)}>
                                <Wallet size={15} />
                              </button>
                              {cobrar && (
                                <button className="btn-icon btn-icon-sm" title="Registrar cobrança" aria-label="Registrar cobrança"
                                  disabled={busy} onClick={() => setCobrando(i)}>
                                  <PhoneCall size={15} />
                                </button>
                              )}
                            </>
                          )}
                          <button className="btn-icon btn-icon-sm" title="Editar" aria-label="Editar parcela"
                            onClick={() => setEditing(i)}><Pencil size={15} /></button>
                          <button className="btn-icon btn-icon-sm" title="Excluir" aria-label="Excluir parcela"
                            onClick={() => setDeleting(i)}><Trash2 size={15} /></button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
            <span>{rows.length} parcela(s)</span>
            <Pagination page={page} totalPages={Math.max(1, Math.ceil(rows.length / perPage))} onPage={setPage} />
          </div>
        </>
      )}

      {editing && (
        <ParcelaForm row={editing === "new" ? null : editing} party={party} defaultKind={defaultKind}
          scope={scope} agreementName={agreementName} createLabel={createLabel} accounts={accounts}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {generating && (
        <GerarParcelasForm party={party} defaultKind={defaultKind} scope={scope} agreementName={agreementName}
          onClose={() => setGenerating(false)}
          onSaved={() => { setGenerating(false); reload(); }} />
      )}
      {partial && (
        <ParcialForm row={partial} accounts={accounts} onClose={() => setPartial(null)}
          onSaved={() => { setPartial(null); reload(); }} />
      )}
      {baixando && (
        <BaixaForm row={baixando} accounts={accounts} onClose={() => setBaixando(null)}
          onSaved={() => { setBaixando(null); reload(); }} />
      )}
      {cobrando && (
        <CobrarForm row={cobrando} onClose={() => setCobrando(null)}
          onSaved={() => { setCobrando(null); reload(); }} />
      )}
      {deleting && (
        <ConfirmDialog title="Excluir parcela"
          message={`Excluir "${deleting.description}" (${brl(num(deleting.totalValue))})? Isso não desfaz pagamentos já feitos fora do sistema.`}
          busy={busy} onCancel={() => setDeleting(null)}
          onConfirm={async () => { if (await run(() => remove("installments", deleting.id), "Parcela excluída.")) setDeleting(null); }} />
      )}
    </div>
  );
}

/** Seletor da conta onde o pagamento entra/sai (grava accountId na parcela). */
function AccountField({ accounts, value, onChange }: {
  accounts: Account[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <SelectField label="Conta" value={value} onChange={onChange}
      placeholder={accounts.length ? "Sem conta vinculada" : "Nenhuma conta cadastrada"}
      options={accounts.map((a) => ({ value: a.id, label: a.name, sub: a.bank || a.kind }))} />
  );
}

function BaixaForm({ row, accounts, onClose, onSaved }: {
  row: Installment; accounts: Account[]; onClose: () => void; onSaved: () => void;
}) {
  const [paidDate, setPaidDate] = useState(today());
  const [accountId, setAccountId] = useState(row.accountId || "");
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    const ok = await act(() => baixarParcela(row, paidDate || today(), accountId), "Parcela baixada.");
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title="Baixar parcela" subtitle={`${row.description} · restante ${brl(num(row.remainingValue))}`}
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Baixar</button></div>}>
      <div className="space-y-4">
        <DateField label="Data do pagamento" value={paidDate} onChange={setPaidDate} />
        <AccountField accounts={accounts} value={accountId} onChange={setAccountId} />
        <p className="text-xs text-slate-500">
          Com conta escolhida, o valor pago entra no saldo e no extrato da Conta Corrente Clínica.
        </p>
      </div>
    </Drawer>
  );
}

/** Tentativa de cobrança (Não Cobrados): histórico em notes, descrição intacta. */
function CobrarForm({ row, onClose, onSaved }: {
  row: Installment; onClose: () => void; onSaved: () => void;
}) {
  const [date, setDate] = useState(today());
  const [obs, setObs] = useState("");
  const [saving, setSaving] = useState(false);
  async function save() {
    const linha = `Tentativa de cobrança em ${fmtDate(date || today())}${obs.trim() ? ` — ${obs.trim()}` : ""}`;
    const notes = row.notes?.trim() ? `${row.notes.trim()}\n${linha}` : linha;
    setSaving(true);
    const ok = await act(
      () => update("installments", row.id, { notes, status: "Vencido" }),
      "Tentativa de cobrança registrada."
    );
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title="Registrar cobrança" subtitle={`${row.description} · restante ${brl(num(row.remainingValue))}`}
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Registrar</button></div>}>
      <div className="space-y-4">
        <DateField label="Data da tentativa" value={date} onChange={setDate} />
        <TextField label="Observação" value={obs} onChange={setObs}
          placeholder="Ex.: liguei, pediu para retornar amanhã" />
        {row.notes && (
          <div className="text-sm text-slate-600 bg-slate-50 rounded-card px-4 py-3 whitespace-pre-line">
            <span className="block text-xs font-semibold text-slate-500 mb-1">Tentativas anteriores</span>
            {row.notes}
          </div>
        )}
      </div>
    </Drawer>
  );
}

function ParcelaForm({ row, party, defaultKind, scope, agreementName, createLabel, accounts, onClose, onSaved }: {
  row: Installment | null; party: "cliente" | "fornecedor" | "ambos";
  defaultKind: "Receber" | "Pagar"; scope?: string; agreementName?: string;
  createLabel: string; accounts: Account[]; onClose: () => void; onSaved: () => void;
}) {
  const [description, setDescription] = useState(row?.description || "");
  const [clientName, setClientName] = useState(row?.clientName || "");
  const [supplierName, setSupplierName] = useState(row?.supplierName || "");
  const [agreement, setAgreement] = useState(agreementName ?? row?.agreementName ?? "");
  const [kind, setKind] = useState(row?.kind || defaultKind);
  const [status, setStatus] = useState(row?.status || "Pendente");
  const [total, setTotal] = useState(row ? moneyInput(row.totalValue) : "");
  const [remaining, setRemaining] = useState(row ? moneyInput(row.remainingValue) : "");
  const [dueDate, setDueDate] = useState(String(row?.dueDate || "").slice(0, 10));
  const [accountId, setAccountId] = useState(row?.accountId || "");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!description.trim()) return toast("Informe a descrição.", "err");
    const totalV = moneyValue(total);
    const remainingV = remaining ? moneyValue(remaining) : totalV;
    if (totalV <= 0) return toast("Informe um valor maior que zero.", "err");
    if (remainingV > totalV) return toast("Valor Restante não pode ser maior que o Valor Total.", "err");
    setSaving(true);
    const body: Record<string, unknown> = {
      description: description.trim(), kind, status, totalValue: totalV, remainingValue: remainingV,
      ...(dueDate ? { dueDate } : {}),
      ...(party !== "fornecedor" && clientName ? { clientName } : {}),
      ...(party !== "cliente" && supplierName ? { supplierName } : {}),
      ...(agreement ? { agreementName: agreement } : {}),
      ...(scope && !row ? { sourceBlock: scope } : {}),
      ...(status === "Pago" ? { paidDate: row?.paidDate || today(), remainingValue: 0 } : {}),
      accountId: accountId || null,
    };
    const ok = await act(
      () => (row ? update("installments", row.id, body) : create("installments", body)),
      row ? "Parcela atualizada." : "Parcela criada."
    );
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <Drawer title={row ? "Editar parcela" : createLabel} onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <TextField label="Descrição" value={description} onChange={setDescription} required />
        {party !== "fornecedor" && <ClientField value={clientName} onChange={setClientName} />}
        {party !== "cliente" && (
          <TextField label="Fornecedor" value={supplierName} onChange={setSupplierName} />
        )}
        {agreementName === undefined && (
          <TextField label="Convênio" value={agreement} onChange={setAgreement} placeholder="Ex.: Dentalvidas" />
        )}
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Tipo" value={kind} onChange={setKind} options={["Receber", "Pagar"]} required />
          <SelectField label="Status" value={status} onChange={setStatus}
            options={["Pendente", "Pago", "Vencido", "Cancelado"]} required />
          <MoneyField label="Valor total" value={total} onChange={setTotal} required />
          <MoneyField label="Valor restante" value={remaining} onChange={setRemaining} />
        </div>
        <DateField label="Vencimento" value={dueDate} onChange={setDueDate} />
        <AccountField accounts={accounts} value={accountId} onChange={setAccountId} />
        <p className="text-xs text-slate-500">Restante vazio = igual ao total. Status Pago zera o restante e registra a data de hoje.</p>
      </div>
    </Drawer>
  );
}

function GerarParcelasForm({ party, defaultKind, scope, agreementName, onClose, onSaved }: {
  party: "cliente" | "fornecedor" | "ambos"; defaultKind: "Receber" | "Pagar";
  scope?: string; agreementName?: string; onClose: () => void; onSaved: () => void;
}) {
  const [description, setDescription] = useState("");
  const [clientName, setClientName] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [total, setTotal] = useState("");
  const [parcelas, setParcelas] = useState("12");
  const [firstDue, setFirstDue] = useState(today());
  const [saving, setSaving] = useState(false);
  const n = Math.max(1, Math.min(60, parseInt(parcelas) || 1));
  const totalV = moneyValue(total);

  async function save() {
    if (!description.trim()) return toast("Informe a descrição.", "err");
    if (totalV <= 0) return toast("Informe um valor total maior que zero.", "err");
    if (!firstDue) return toast("Informe o primeiro vencimento.", "err");
    setSaving(true);
    const ok = await act(
      () => gerarParcelas({
        description: description.trim(), total: totalV, parcelas: n, firstDue,
        kind: defaultKind, clientName: clientName || undefined,
        supplierName: supplierName || undefined, agreementName, sourceBlock: scope,
      }),
      `${n} parcela(s) gerada(s).`
    );
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <Drawer title="Gerar parcelas (carnê)" subtitle="Parcelas mensais iguais, vencendo no mesmo dia"
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Gerar {n} parcela(s)</button></div>}>
      <div className="space-y-4">
        <TextField label="Descrição" value={description} onChange={setDescription} required
          placeholder="Ex.: Tratamento ortodôntico" />
        {party !== "fornecedor" && <ClientField value={clientName} onChange={setClientName} />}
        {party !== "cliente" && <TextField label="Fornecedor" value={supplierName} onChange={setSupplierName} />}
        <div className="grid grid-cols-2 gap-3">
          <MoneyField label="Valor total" value={total} onChange={setTotal} required />
          <TextField label="Nº de parcelas" value={parcelas} onChange={(v) => setParcelas(v.replace(/\D/g, ""))} required />
        </div>
        <DateField label="Primeiro vencimento" value={firstDue} onChange={setFirstDue} required />
        {totalV > 0 && (
          <p className="text-sm text-slate-600 bg-slate-50 rounded-card px-4 py-3">
            {n}× de aproximadamente <strong>{brl(totalV / n)}</strong> (a última parcela absorve o arredondamento).
          </p>
        )}
      </div>
    </Drawer>
  );
}

function ParcialForm({ row, accounts, onClose, onSaved }: {
  row: Installment; accounts: Account[]; onClose: () => void; onSaved: () => void;
}) {
  const [valor, setValor] = useState("");
  const [paidDate, setPaidDate] = useState(today());
  const [accountId, setAccountId] = useState(row.accountId || "");
  const [saving, setSaving] = useState(false);
  const restante = num(row.remainingValue);
  async function save() {
    const v = moneyValue(valor);
    if (v <= 0) return toast("Informe o valor recebido/pago.", "err");
    if (v > restante) return toast(`Valor maior que o restante (${brl(restante)}).`, "err");
    setSaving(true);
    const ok = await act(() => pagarParcial(row, v, paidDate || today(), accountId),
      v >= restante ? "Parcela quitada." : "Pagamento parcial registrado.");
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title="Pagamento parcial" subtitle={`${row.description} · restante ${brl(restante)}`}
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Registrar</button></div>}>
      <div className="space-y-4">
        <MoneyField label="Valor do pagamento" value={valor} onChange={setValor} required />
        <DateField label="Data do pagamento" value={paidDate} onChange={setPaidDate} />
        <AccountField accounts={accounts} value={accountId} onChange={setAccountId} />
        <p className="text-xs text-slate-500">O valor abate do restante e, com conta escolhida, entra no saldo e no extrato dela. Se zerar, a parcela vira Pago com esta data.</p>
      </div>
    </Drawer>
  );
}
