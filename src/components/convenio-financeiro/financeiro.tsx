"use client";
import { useMemo, useState } from "react";
import {
  ArrowLeftRight, Check, Gift, Pencil, Plus, ReceiptText, Trash2, Undo2,
} from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/components/Pagination";
import { brl, fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
  act, addMonthsISO, create, currentMonth, fetchAll, gerarParcelas, inMonth,
  installmentPaidAmount, installmentSignedPaidAmount,
  isCancelled, isOpenInstallment, isOverdueInstallment, isPaid, monthLabel, norm, num,
  remove, today, update,
  type Account, type Appointment, type Installment, type Row, type Tx,
} from "./api";
import {
  Bars, ClientField, DateField, EmptyNote, ErrorBox, Kpis, Loading, MoneyField,
  MonthFilter, SelectField, StatusPill, TextField, moneyInput, moneyValue, useLoad,
} from "./ui";
import ParcelasPanel from "./parcelas";
import { AssinantesPanel, GerarMesButton } from "./mensalidades";

/** Telas operacionais do Financeiro — saldo, baixa e cálculo reais. */

type Professional = Row & { name: string };
type Procedure = Row & { name: string; price: unknown };
type Loyalty = Row & { clientName: string; points: number; reason: string; createdAt?: string };

/* ------------------------------------------------------------------ */
/* Conta Corrente Clínica: saldo calculado, extrato e transferência    */
/* ------------------------------------------------------------------ */
export function ContasClinica() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [accounts, txs, installments] = await Promise.all([
      fetchAll<Account>("financialAccounts"),
      fetchAll<Tx>("financialTransactions"),
      fetchAll<Installment>("installments"),
    ]);
    return { accounts, txs, installments };
  });
  const [editing, setEditing] = useState<Account | "new" | null>(null);
  const [extrato, setExtrato] = useState<Account | null>(null);
  const [transferindo, setTransferindo] = useState(false);
  const [deleting, setDeleting] = useState<Account | null>(null);

  const saldo = (accountId: string) =>
    (data?.txs || [])
      .filter((t) => t.accountId === accountId && isPaid(t) && !isCancelled(t))
      .reduce((s, t) => s + (norm(t.kind) === "receita" ? num(t.amount) : -num(t.amount)), 0)
    + (data?.installments || [])
      .filter((i) => i.accountId === accountId)
      .reduce((s, i) => s + installmentSignedPaidAmount(i), 0);
  const parcelasPagas = (data?.installments || []).filter((i) => installmentPaidAmount(i) > 0);
  const parcelasPagasSemConta = parcelasPagas.filter((i) => !i.accountId).length;

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  const accounts = data?.accounts || [];

  return (
    <div>
      <Kpis items={[
        { label: "Saldo total das contas", value: brl(accounts.reduce((s, a) => s + saldo(a.id), 0)), sub: "lançamentos e parcelas pagos vinculados à conta" },
        { label: "Contas cadastradas", value: String(accounts.length) },
        { label: "Lançamentos pagos sem conta", value: String((data?.txs || []).filter((t) => isPaid(t) && !t.accountId).length), sub: "vincule a conta em Vendas Pag Todos" },
        { label: "Parcelas pagas sem conta", value: String(parcelasPagasSemConta), sub: `de ${parcelasPagas.length} parcela(s) com pagamento — escolha a conta na baixa` },
      ]} />
      <div className="flex flex-wrap gap-2 justify-end mb-4">
        <button className="btn-ghost" disabled={accounts.length < 2} onClick={() => setTransferindo(true)}>
          <ArrowLeftRight size={15} />Transferir entre contas
        </button>
        <button className="btn-primary" onClick={() => setEditing("new")}><Plus size={15} />Nova Conta</button>
      </div>
      {accounts.length === 0 ? (
        <EmptyNote>
          Nenhuma conta cadastrada. Cadastre a conta da clínica (banco, agência, número); o saldo é
          calculado dos lançamentos pagos e das parcelas pagas vinculados a ela, e a transferência
          entre contas gera os dois lançamentos automaticamente.
        </EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[820px]">
            <thead><tr><th>Conta</th><th>Tipo</th><th>Banco</th><th>Agência / Número</th><th>Saldo calculado</th><th aria-label="Ações" /></tr></thead>
            <tbody>
              {accounts.map((a) => {
                const s = saldo(a.id);
                return (
                  <tr key={a.id}>
                    <td className="font-medium text-slate-900">{a.name}
                      {a.description && <span className="block text-xs text-slate-500">{a.description}</span>}</td>
                    <td>{a.kind}</td>
                    <td>{a.bank || "—"}</td>
                    <td>{[a.agency, a.accountNumber].filter(Boolean).join(" / ") || "—"}</td>
                    <td className={`tabular-nums font-bold ${s < 0 ? "text-red-600" : "text-slate-900"}`}>{brl(s)}</td>
                    <td><span className="flex gap-1 justify-end">
                      <button className="btn-ghost !px-3 !py-1 text-sm" onClick={() => setExtrato(a)}>
                        <ReceiptText size={14} />Extrato
                      </button>
                      <button className="btn-icon btn-icon-sm" title="Editar conta" aria-label="Editar conta" onClick={() => setEditing(a)}><Pencil size={15} /></button>
                      <button className="btn-icon btn-icon-sm" title="Excluir conta" aria-label="Excluir conta" onClick={() => setDeleting(a)}><Trash2 size={15} /></button>
                    </span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ContaForm row={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {extrato && data && (
        <ExtratoDrawer account={extrato} txs={data.txs.filter((t) => t.accountId === extrato.id)}
          installments={data.installments.filter((i) => i.accountId === extrato.id)}
          onClose={() => setExtrato(null)} />
      )}
      {transferindo && (
        <TransferenciaForm accounts={accounts} onClose={() => setTransferindo(false)}
          onSaved={() => { setTransferindo(false); reload(); }} />
      )}
      {deleting && (
        <ConfirmDialog title="Excluir conta"
          message={`Excluir a conta "${deleting.name}"? Os lançamentos e parcelas vinculados continuam existindo, só perdem o vínculo de saldo.`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            if (await act(() => remove("financialAccounts", deleting.id), "Conta excluída.")) { setDeleting(null); reload(); }
          }} />
      )}
    </div>
  );
}

function ContaForm({ row, onClose, onSaved }: { row: Account | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(row?.name || "");
  const [kind, setKind] = useState(row?.kind || "Conta");
  const [bank, setBank] = useState(row?.bank || "");
  const [agency, setAgency] = useState(row?.agency || "");
  const [accountNumber, setAccountNumber] = useState(row?.accountNumber || "");
  const [description, setDescription] = useState(row?.description || "");
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!name.trim()) return toast("Informe o nome da conta.", "err");
    setSaving(true);
    const body: Record<string, unknown> = {
      name: name.trim(), kind,
      ...(bank.trim() ? { bank: bank.trim() } : {}),
      ...(agency.trim() ? { agency: agency.trim() } : {}),
      ...(accountNumber.trim() ? { accountNumber: accountNumber.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
    };
    const ok = await act(() => (row ? update("financialAccounts", row.id, body) : create("financialAccounts", body)),
      row ? "Conta atualizada." : "Conta criada.");
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title={row ? "Editar conta" : "Nova Conta"} onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <TextField label="Nome" value={name} onChange={setName} required />
        <SelectField label="Tipo" value={kind} onChange={setKind} required
          options={["Conta", "Conta Bancária", "Cartão de Crédito", "Caixa"]} />
        <TextField label="Banco" value={bank} onChange={setBank} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Agência" value={agency} onChange={setAgency} />
          <TextField label="Número da conta" value={accountNumber} onChange={setAccountNumber} />
        </div>
        <TextField label="Descrição" value={description} onChange={setDescription} />
      </div>
    </Drawer>
  );
}

function ExtratoDrawer({ account, txs, installments, onClose }: {
  account: Account; txs: Tx[]; installments: Installment[]; onClose: () => void;
}) {
  type Entry = {
    id: string; date: string; description: string; party?: string | null;
    category: string; status: string; signed: number; display: number;
  };
  const entries: Entry[] = [
    ...txs.map((t): Entry => ({
      id: `tx-${t.id}`,
      date: String(t.paidDate || t.dueDate || t.createdAt || ""),
      description: t.description, party: t.payerPayee,
      category: t.category || "Lançamento", status: t.status,
      signed: isPaid(t) && !isCancelled(t)
        ? (norm(t.kind) === "receita" ? num(t.amount) : -num(t.amount)) : 0,
      display: num(t.amount),
    })),
    // Parcela vinculada: entra o valor já pago (baixa total ou parcial).
    ...installments
      .filter((i) => installmentPaidAmount(i) > 0)
      .map((i): Entry => ({
        id: `inst-${i.id}`,
        date: String(i.paidDate || i.updatedAt || i.dueDate || i.createdAt || ""),
        description: i.description,
        party: i.clientName || i.supplierName || i.agreementName,
        category: i.kind === "Pagar" ? "Parcela a pagar" : "Parcela recebida",
        status: i.status,
        signed: installmentSignedPaidAmount(i),
        display: installmentPaidAmount(i),
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  let running = 0;
  const withBalance = entries.map((e) => {
    running += e.signed;
    return { e, balance: running };
  }).reverse();
  return (
    <Drawer title={`Extrato — ${account.name}`}
      subtitle="Lançamentos e parcelas pagos vinculados, do mais recente ao mais antigo"
      onClose={onClose} wide>
      {entries.length === 0 ? (
        <EmptyNote>Nenhum movimento vinculado a esta conta. Vincule a conta ao lançar em Vendas Pag Todos, escolha a conta na baixa da parcela, ou transfira de outra conta.</EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[620px]">
            <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Status</th><th>Valor</th><th>Saldo</th></tr></thead>
            <tbody>
              {withBalance.map(({ e, balance }) => (
                <tr key={e.id}>
                  <td>{fmtDate(e.date) || "—"}</td>
                  <td className="font-medium text-slate-900">{e.description}
                    {e.party && <span className="block text-xs text-slate-500">{e.party}</span>}</td>
                  <td>{e.category}</td>
                  <td><StatusPill status={e.status} /></td>
                  <td className={`tabular-nums font-semibold ${e.signed < 0 ? "text-red-600" : e.signed > 0 ? "text-emerald-700" : "text-slate-400"}`}>
                    {e.signed ? `${e.signed < 0 ? "−" : "+"} ${brl(Math.abs(e.signed))}` : brl(e.display)}
                  </td>
                  <td className="tabular-nums">{brl(balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-slate-500 mt-3">Só movimento pago mexe no saldo; lançamento pendente aparece no extrato sem somar. Parcela com pagamento parcial entra pelo valor já pago.</p>
    </Drawer>
  );
}

function TransferenciaForm({ accounts, onClose, onSaved }: {
  accounts: Account[]; onClose: () => void; onSaved: () => void;
}) {
  const [from, setFrom] = useState(accounts[0]?.id || "");
  const [to, setTo] = useState(accounts[1]?.id || "");
  const [value, setValue] = useState("");
  const [date, setDate] = useState(today());
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!from || !to || from === to) return toast("Escolha contas de origem e destino diferentes.", "err");
    if (moneyValue(value) <= 0) return toast("Informe o valor da transferência.", "err");
    const fromName = accounts.find((a) => a.id === from)?.name || "conta";
    const toName = accounts.find((a) => a.id === to)?.name || "conta";
    setSaving(true);
    const ok = await act(async () => {
      await create("financialTransactions", {
        kind: "Despesa", description: `Transferência para ${toName}`, amount: moneyValue(value),
        status: "Pago", paidDate: date, dueDate: date, accountId: from,
        category: "Transferência entre contas", payerPayee: toName, sourceBlock: "vendas-pag-todos",
      });
      await create("financialTransactions", {
        kind: "Receita", description: `Transferência de ${fromName}`, amount: moneyValue(value),
        status: "Pago", paidDate: date, dueDate: date, accountId: to,
        category: "Transferência entre contas", payerPayee: fromName, sourceBlock: "vendas-pag-todos",
      });
    }, "Transferência registrada nas duas contas.");
    setSaving(false);
    if (ok) onSaved();
  }
  const options = accounts.map((a) => ({ value: a.id, label: a.name, sub: a.bank || a.kind }));
  return (
    <Drawer title="Transferir entre contas" subtitle="Gera a saída numa conta e a entrada na outra"
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Transferir</button></div>}>
      <div className="space-y-4">
        <SelectField label="Conta de origem" value={from} onChange={setFrom} options={options} required />
        <SelectField label="Conta de destino" value={to} onChange={setTo} options={options} required />
        <MoneyField label="Valor" value={value} onChange={setValue} required />
        <DateField label="Data" value={date} onChange={setDate} required />
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Vendas Pag Todos: lançamentos com conta, categoria, baixar/estornar */
/* ------------------------------------------------------------------ */
export function VendasPagTodos() {
  const [month, setMonth] = useState(currentMonth());
  const { data, loading, error, reload } = useLoad(async () => {
    const [txs, accounts, categories] = await Promise.all([
      fetchAll<Tx>("financialTransactions", { scope: "vendas-pag-todos" }),
      fetchAll<Account>("financialAccounts"),
      fetchAll<Row & { name: string }>("expenseCategories"),
    ]);
    return { txs, accounts, categories };
  });
  const [q, setQ] = useState("");
  const [fKind, setFKind] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Tx | "new" | null>(null);
  const [deleting, setDeleting] = useState<Tx | null>(null);
  const [busy, setBusy] = useState(false);
  const accountName = (id?: string | null) => data?.accounts.find((a) => a.id === id)?.name || "—";

  const rows = (data?.txs || [])
    .filter((t) => !fKind || t.kind === fKind)
    .filter((t) => !fStatus || t.status === fStatus)
    .filter((t) => !q || norm(`${t.description} ${t.payerPayee || ""} ${t.category || ""}`).includes(norm(q)))
    .sort((a, b) => String(b.dueDate || b.createdAt || "").localeCompare(String(a.dueDate || a.createdAt || "")));
  const doMes = (data?.txs || []).filter((t) => isPaid(t) && inMonth(t.paidDate, month));
  const perPage = 15;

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
      <div className="w-44 mb-4"><MonthFilter value={month} onChange={setMonth} /></div>
      <Kpis items={[
        { label: `Recebido em ${monthLabel(month)}`, value: brl(doMes.filter((t) => norm(t.kind) === "receita").reduce((s, t) => s + num(t.amount), 0)) },
        { label: `Pago em ${monthLabel(month)}`, value: brl(doMes.filter((t) => norm(t.kind) === "despesa").reduce((s, t) => s + num(t.amount), 0)) },
        { label: "Pendente (total)", value: brl((data?.txs || []).filter((t) => !isPaid(t) && !isCancelled(t)).reduce((s, t) => s + num(t.amount), 0)) },
        { label: "Lançamentos", value: String(data?.txs.length || 0) },
      ]} />
      <div className="flex flex-wrap gap-2 items-end mb-4">
        <div className="flex-1 min-w-[200px]">
          <TextField label="Buscar" value={q} placeholder="Descrição, cliente/fornecedor, categoria..."
            onChange={(v) => { setQ(v); setPage(1); }} />
        </div>
        <div className="w-40"><SelectField label="Tipo" value={fKind} placeholder="Todos" options={["Receita", "Despesa"]}
          onChange={(v) => { setFKind(v); setPage(1); }} /></div>
        <div className="w-44"><SelectField label="Status" value={fStatus} placeholder="Todos"
          options={["Pendente", "Pago", "Vencido", "Cancelado"]} onChange={(v) => { setFStatus(v); setPage(1); }} /></div>
        <button className="btn-primary" onClick={() => setEditing("new")}><Plus size={15} />Novo Lançamento</button>
      </div>
      {rows.length === 0 ? (
        <EmptyNote>Nenhum lançamento com esses filtros. Lance receitas e despesas com conta e categoria: é daqui que sai o saldo da Conta Corrente Clínica e o fluxo do Dashboard.</EmptyNote>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table min-w-[960px]">
              <thead><tr><th>Descrição</th><th>Tipo</th><th>Cliente/Fornecedor</th><th>Categoria</th><th>Conta</th><th>Vencimento</th><th>Valor</th><th>Status</th><th aria-label="Ações" /></tr></thead>
              <tbody>
                {rows.slice((page - 1) * perPage, page * perPage).map((t) => (
                  <tr key={t.id}>
                    <td className="font-medium text-slate-900">{t.description}
                      {t.paidDate && <span className="block text-xs text-slate-500">Pago em {fmtDate(t.paidDate)}</span>}</td>
                    <td>{t.kind}</td>
                    <td>{t.payerPayee || "—"}</td>
                    <td>{t.category || "—"}</td>
                    <td>{accountName(t.accountId)}</td>
                    <td>{fmtDate(t.dueDate) || "—"}</td>
                    <td className={`tabular-nums font-semibold ${norm(t.kind) === "despesa" ? "text-red-600" : "text-emerald-700"}`}>
                      {norm(t.kind) === "despesa" ? "− " : "+ "}{brl(num(t.amount))}
                    </td>
                    <td><StatusPill status={t.status} /></td>
                    <td><span className="flex gap-1 justify-end">
                      {!isPaid(t) && !isCancelled(t) && (
                        <button className="btn-icon btn-icon-sm" title="Baixar (marcar pago hoje)" aria-label="Baixar lançamento"
                          disabled={busy}
                          onClick={() => run(() => update("financialTransactions", t.id, { status: "Pago", paidDate: today() }), "Lançamento baixado.")}>
                          <Check size={15} /></button>
                      )}
                      {isPaid(t) && (
                        <button className="btn-icon btn-icon-sm" title="Estornar baixa" aria-label="Estornar lançamento"
                          disabled={busy}
                          onClick={() => run(() => update("financialTransactions", t.id, { status: "Pendente", paidDate: "" }), "Baixa estornada.")}>
                          <Undo2 size={15} /></button>
                      )}
                      <button className="btn-icon btn-icon-sm" title="Editar" aria-label="Editar lançamento" onClick={() => setEditing(t)}><Pencil size={15} /></button>
                      <button className="btn-icon btn-icon-sm" title="Excluir" aria-label="Excluir lançamento" onClick={() => setDeleting(t)}><Trash2 size={15} /></button>
                    </span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
            <span>{rows.length} lançamento(s)</span>
            <Pagination page={page} totalPages={Math.max(1, Math.ceil(rows.length / perPage))} onPage={setPage} />
          </div>
        </>
      )}
      {editing && data && (
        <LancamentoForm row={editing === "new" ? null : editing} accounts={data.accounts}
          categories={data.categories.map((c) => c.name)}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
      {deleting && (
        <ConfirmDialog title="Excluir lançamento" message={`Excluir "${deleting.description}" (${brl(num(deleting.amount))})?`}
          busy={busy} onCancel={() => setDeleting(null)}
          onConfirm={async () => { if (await run(() => remove("financialTransactions", deleting.id), "Lançamento excluído.")) setDeleting(null); }} />
      )}
    </div>
  );
}

function LancamentoForm({ row, accounts, categories, onClose, onSaved }: {
  row: Tx | null; accounts: Account[]; categories: string[]; onClose: () => void; onSaved: () => void;
}) {
  const [description, setDescription] = useState(row?.description || "");
  const [kind, setKind] = useState(row?.kind || "Receita");
  const [amount, setAmount] = useState(row ? moneyInput(row.amount) : "");
  const [payerPayee, setPayerPayee] = useState(row?.payerPayee || "");
  const [category, setCategory] = useState(row?.category || "");
  const [accountId, setAccountId] = useState(row?.accountId || "");
  const [dueDate, setDueDate] = useState(String(row?.dueDate || "").slice(0, 10));
  const [status, setStatus] = useState(row?.status || "Pendente");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!description.trim()) return toast("Informe a descrição.", "err");
    if (moneyValue(amount) <= 0) return toast("Informe um valor maior que zero.", "err");
    setSaving(true);
    const ok = await act(async () => {
      if (category.trim() && !categories.some((c) => norm(c) === norm(category))) {
        await create("expenseCategories", { name: category.trim() }).catch(() => null);
      }
      const body: Record<string, unknown> = {
        description: description.trim(), kind, amount: moneyValue(amount), status,
        ...(payerPayee.trim() ? { payerPayee: payerPayee.trim() } : {}),
        ...(category.trim() ? { category: category.trim() } : {}),
        ...(accountId ? { accountId } : {}),
        ...(dueDate ? { dueDate } : {}),
        ...(status === "Pago" ? { paidDate: row?.paidDate || today() } : {}),
        ...(!row ? { sourceBlock: "vendas-pag-todos" } : {}),
      };
      return row ? update("financialTransactions", row.id, body) : create("financialTransactions", body);
    }, row ? "Lançamento atualizado." : "Lançamento criado.");
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <Drawer title={row ? "Editar lançamento" : "Novo Lançamento"} onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <TextField label="Descrição" value={description} onChange={setDescription} required />
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Tipo" value={kind} onChange={setKind} options={["Receita", "Despesa"]} required />
          <MoneyField label="Valor" value={amount} onChange={setAmount} required />
        </div>
        <ClientField label="Cliente/Fornecedor" value={payerPayee} onChange={setPayerPayee} />
        <SelectField label="Categoria" value={category} onChange={setCategory} allowCustom
          placeholder="Buscar ou digitar categoria nova" options={categories} />
        <SelectField label="Conta" value={accountId} onChange={setAccountId} placeholder="Sem conta vinculada"
          options={accounts.map((a) => ({ value: a.id, label: a.name, sub: a.bank || a.kind }))} />
        <div className="grid grid-cols-2 gap-3">
          <DateField label="Vencimento" value={dueDate} onChange={setDueDate} />
          <SelectField label="Status" value={status} onChange={setStatus}
            options={["Pendente", "Pago", "Vencido", "Cancelado"]} required />
        </div>
        <p className="text-xs text-slate-500">Categoria nova digitada entra no plano de contas. Lançamento pago com conta mexe no saldo da Conta Corrente Clínica.</p>
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Pagamento Premiação: % sobre atendimentos atendidos do mês          */
/* ------------------------------------------------------------------ */
export function PagamentoPremiacao() {
  const [month, setMonth] = useState(currentMonth());
  const [pct, setPct] = useState("10");
  const { data, loading, error, reload } = useLoad(async () => {
    const [appointments, professionals, procedures, txs] = await Promise.all([
      fetchAll<Appointment>("appointments"),
      fetchAll<Professional>("professionals"),
      fetchAll<Procedure>("procedures"),
      fetchAll<Tx>("financialTransactions", { scope: "pagamento-premiacao" }),
    ]);
    return { appointments, professionals, procedures, txs };
  });
  const [busyName, setBusyName] = useState<string | null>(null);
  const pctNum = Math.max(0, Math.min(100, parseFloat(pct.replace(",", ".")) || 0));

  const rows = useMemo(() => {
    if (!data) return [];
    const priceByName = new Map(data.procedures.map((p) => [norm(p.name), num(p.price)]));
    const nameById = new Map(data.professionals.map((p) => [p.id, p.name]));
    const byProf = new Map<string, { nome: string; atendimentos: number; base: number }>();
    for (const a of data.appointments) {
      if (!inMonth(a.date, month) || !norm(a.status).startsWith("atendido")) continue;
      const nome = (a.professionalId && nameById.get(a.professionalId)) || "Sem prestador na agenda";
      const cur = byProf.get(nome) || { nome, atendimentos: 0, base: 0 };
      cur.atendimentos++;
      cur.base += priceByName.get(norm(a.procedureName)) || 0;
      byProf.set(nome, cur);
    }
    return [...byProf.values()]
      .map((r) => ({ ...r, premiacao: Math.round(r.base * pctNum) / 100 }))
      .sort((a, b) => b.premiacao - a.premiacao);
  }, [data, month, pctNum]);

  const jaGerado = (nome: string) => (data?.txs || []).some((t) =>
    norm(t.payerPayee) === norm(nome) && !isCancelled(t) &&
    t.description.includes(`Premiação ${monthLabel(month)}`));

  async function gerar(nome: string, valor: number) {
    setBusyName(nome);
    const ok = await act(() => create("financialTransactions", {
      kind: "Despesa",
      description: `Premiação ${monthLabel(month)} — ${nome} (${pctNum}% dos atendimentos)`,
      amount: valor, status: "Pendente", payerPayee: nome, category: "Premiação",
      dueDate: addMonthsISO(`${month}-01`, 1), sourceBlock: "pagamento-premiacao",
    }), `Lançamento de premiação de ${nome} gerado.`);
    setBusyName(null);
    if (ok) reload();
  }

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <div className="flex flex-wrap gap-3 items-end mb-4">
        <div className="w-44"><MonthFilter value={month} onChange={setMonth} /></div>
        <div className="w-40">
          <TextField label="% de premiação" value={pct} onChange={(v) => setPct(v.replace(/[^\d.,]/g, ""))} />
        </div>
        <p className="text-sm text-slate-500 pb-2">
          Base = preço de tabela dos procedimentos atendidos (status Atendido) na Agenda no mês.
        </p>
      </div>
      <Kpis items={[
        { label: `Atendimentos atendidos em ${monthLabel(month)}`, value: String(rows.reduce((s, r) => s + r.atendimentos, 0)) },
        { label: "Base de cálculo", value: brl(rows.reduce((s, r) => s + r.base, 0)) },
        { label: `Premiação total (${pctNum}%)`, value: brl(rows.reduce((s, r) => s + r.premiacao, 0)) },
        { label: "Prestadores", value: String(rows.length) },
      ]} />
      {rows.length === 0 ? (
        <EmptyNote>
          Nenhum atendimento com status Atendido em {monthLabel(month)}. A premiação é calculada da
          Agenda real: atendimentos atendidos × preço de tabela do procedimento × o % acima.
          Confirme os atendimentos na Agenda para a conta aparecer.
        </EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[780px]">
            <thead><tr><th>Prestador</th><th>Atendimentos</th><th>Base (tabela)</th><th>Premiação</th><th aria-label="Ações" /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.nome}>
                  <td className="font-medium text-slate-900">{r.nome}</td>
                  <td>{r.atendimentos}</td>
                  <td className="tabular-nums">{brl(r.base)}</td>
                  <td className="tabular-nums font-bold">{brl(r.premiacao)}</td>
                  <td className="text-right">
                    {jaGerado(r.nome)
                      ? <span className="pill pill-success">Lançamento gerado</span>
                      : <button className="btn-ghost !px-3 !py-1 text-sm" disabled={busyName === r.nome || r.premiacao <= 0}
                          onClick={() => gerar(r.nome, r.premiacao)}>
                          <Gift size={14} />Gerar lançamento
                        </button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-slate-500 mt-3">
        O lançamento gerado entra como despesa pendente com vencimento no dia 1º do mês seguinte;
        baixe em Vendas Pag Todos ou edite por lá. Procedimento sem preço de tabela entra com base zero.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cobranças Recorrência                                               */
/* ------------------------------------------------------------------ */
export function CobrancasRecorrencia() {
  const { data, loading, error, reload } = useLoad(() =>
    fetchAll<Installment>("installments", { scope: "cobrancas-recorrencia" }));
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const groups = useMemo(() => {
    const byId = new Map<string, Installment[]>();
    for (const i of data || []) {
      const key = i.recurrenceId || `avulsa-${i.id}`;
      byId.set(key, [...(byId.get(key) || []), i]);
    }
    return [...byId.entries()].map(([id, items]) => {
      const sorted = items.slice().sort((a, b) => String(a.dueDate || "").localeCompare(String(b.dueDate || "")));
      const first = sorted[0];
      return {
        id, items: sorted,
        descricao: first.description.replace(/ \(\d+\/\d+\)$/, ""),
        parte: first.clientName || first.supplierName || "—",
        kind: first.kind,
        mensal: num(first.totalValue),
        pagas: sorted.filter((i) => isPaid(i)).length,
        abertas: sorted.filter(isOpenInstallment),
        proxima: sorted.find(isOpenInstallment)?.dueDate || null,
      };
    }).sort((a, b) => String(a.proxima || "9999").localeCompare(String(b.proxima || "9999")));
  }, [data]);

  async function cancelarFuturas(g: (typeof groups)[number]) {
    const futuras = g.abertas.filter((i) => !i.dueDate || String(i.dueDate).slice(0, 10) >= today());
    if (!futuras.length) return toast("Não há parcelas futuras em aberto nesta recorrência.", "err");
    setBusyId(g.id);
    const ok = await act(async () => {
      for (const i of futuras) await update("installments", i.id, { status: "Cancelado" });
    }, `${futuras.length} parcela(s) futura(s) cancelada(s).`);
    setBusyId(null);
    if (ok) reload();
  }

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <Kpis items={[
        { label: "Recorrências ativas", value: String(groups.filter((g) => g.abertas.length > 0).length) },
        { label: "Valor mensal recorrente", value: brl(groups.filter((g) => g.abertas.length > 0).reduce((s, g) => s + g.mensal, 0)) },
        { label: "Parcelas futuras em aberto", value: String(groups.reduce((s, g) => s + g.abertas.length, 0)) },
        { label: "Total a receber/pagar", value: brl(groups.reduce((s, g) => s + g.abertas.reduce((x, i) => x + num(i.remainingValue), 0), 0)) },
      ]} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={15} />Nova recorrência</button>
      </div>
      {groups.length === 0 ? (
        <EmptyNote>
          Nenhuma recorrência criada. A recorrência gera de uma vez as parcelas mensais dos próximos
          meses (aluguel, mensalidade, assinatura) já ligadas entre si — dá para cancelar as futuras
          sem tocar nas pagas.
        </EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[860px]">
            <thead><tr><th>Descrição</th><th>Cliente/Fornecedor</th><th>Tipo</th><th>Valor mensal</th><th>Parcelas</th><th>Próximo vencimento</th><th aria-label="Ações" /></tr></thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.id}>
                  <td className="font-medium text-slate-900">{g.descricao}</td>
                  <td>{g.parte}</td>
                  <td>{g.kind}</td>
                  <td className="tabular-nums font-semibold">{brl(g.mensal)}</td>
                  <td>{g.pagas}/{g.items.length} pagas · {g.abertas.length} abertas</td>
                  <td>{fmtDate(g.proxima) || "—"}</td>
                  <td className="text-right">
                    {g.abertas.length > 0 && (
                      <button className="btn-ghost !px-3 !py-1 text-sm" disabled={busyId === g.id}
                        onClick={() => cancelarFuturas(g)}>
                        Cancelar futuras
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-8">
        <h3 className="font-semibold text-slate-900 mb-3">Parcelas das recorrências</h3>
        <ParcelasPanel scope="cobrancas-recorrencia" party="ambos" defaultKind="Receber"
          allowCreate={false} allowGenerate={false}
          emptyNote="Nenhuma parcela de recorrência ainda." />
      </div>
      {creating && (
        <RecorrenciaForm onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); }} />
      )}
    </div>
  );
}

function RecorrenciaForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [description, setDescription] = useState("");
  const [clientName, setClientName] = useState("");
  const [kind, setKind] = useState<"Receber" | "Pagar">("Receber");
  const [monthly, setMonthly] = useState("");
  const [meses, setMeses] = useState("12");
  const [firstDue, setFirstDue] = useState(today());
  const [saving, setSaving] = useState(false);
  const n = Math.max(1, Math.min(60, parseInt(meses) || 1));

  async function save() {
    if (!description.trim()) return toast("Informe a descrição.", "err");
    if (moneyValue(monthly) <= 0) return toast("Informe o valor mensal.", "err");
    if (!firstDue) return toast("Informe o primeiro vencimento.", "err");
    setSaving(true);
    const ok = await act(() => gerarParcelas({
      description: description.trim(), total: moneyValue(monthly) * n, parcelas: n,
      firstDue, kind, clientName: kind === "Receber" ? clientName || undefined : undefined,
      supplierName: kind === "Pagar" ? clientName || undefined : undefined,
      sourceBlock: "cobrancas-recorrencia",
      recurrenceId: globalThis.crypto?.randomUUID?.() || `rec-${Date.now()}`,
    }), `Recorrência criada com ${n} parcela(s).`);
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <Drawer title="Nova recorrência" subtitle="Gera as parcelas mensais dos próximos meses"
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Criar recorrência</button></div>}>
      <div className="space-y-4">
        <TextField label="Descrição" value={description} onChange={setDescription} required
          placeholder="Ex.: Aluguel da clínica" />
        <ClientField label="Cliente/Fornecedor" value={clientName} onChange={setClientName} />
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Tipo" value={kind} onChange={(v) => setKind(v as "Receber" | "Pagar")}
            options={["Receber", "Pagar"]} required />
          <MoneyField label="Valor mensal" value={monthly} onChange={setMonthly} required />
          <TextField label="Meses" value={meses} onChange={(v) => setMeses(v.replace(/\D/g, ""))} required />
          <DateField label="Primeiro vencimento" value={firstDue} onChange={setFirstDue} required />
        </div>
        {moneyValue(monthly) > 0 && (
          <p className="text-sm text-slate-600 bg-slate-50 rounded-card px-4 py-3">
            {n} parcela(s) de <strong>{brl(moneyValue(monthly))}</strong>, total {brl(moneyValue(monthly) * n)}.
          </p>
        )}
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Cartão Fidelidade: pontos por cliente                               */
/* ------------------------------------------------------------------ */
export function CartaoFidelidade() {
  const { data, loading, error, reload } = useLoad(() => fetchAll<Loyalty>("loyaltyMovements"));
  const [movendo, setMovendo] = useState<"creditar" | "resgatar" | null>(null);
  const [deleting, setDeleting] = useState<Loyalty | null>(null);

  const saldos = useMemo(() => {
    const byClient = new Map<string, number>();
    for (const m of data || []) byClient.set(m.clientName, (byClient.get(m.clientName) || 0) + m.points);
    return [...byClient.entries()].map(([cliente, pontos]) => ({ cliente, pontos }))
      .sort((a, b) => b.pontos - a.pontos);
  }, [data]);
  const movimentos = (data || []).slice()
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <Kpis items={[
        { label: "Clientes com pontos", value: String(saldos.filter((s) => s.pontos > 0).length) },
        { label: "Pontos em circulação", value: String(saldos.reduce((s, x) => s + Math.max(0, x.pontos), 0)) },
        { label: "Creditados (total)", value: String((data || []).filter((m) => m.points > 0).reduce((s, m) => s + m.points, 0)) },
        { label: "Resgatados (total)", value: String(Math.abs((data || []).filter((m) => m.points < 0).reduce((s, m) => s + m.points, 0))) },
      ]} />
      <div className="flex flex-wrap gap-2 justify-end mb-4">
        <button className="btn-ghost" onClick={() => setMovendo("resgatar")}>Resgatar pontos</button>
        <button className="btn-primary" onClick={() => setMovendo("creditar")}><Plus size={15} />Creditar pontos</button>
      </div>
      {saldos.length === 0 ? (
        <EmptyNote>Nenhum ponto lançado ainda. Credite pontos por atendimento/compra e resgate como desconto ou brinde — o saldo é a soma dos movimentos de cada cliente.</EmptyNote>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Ranking de saldos</h3>
            <Bars items={saldos.slice(0, 10).map((s) => ({ label: s.cliente, value: s.pontos }))}
              format={(v) => `${v} pts`} />
            <div className="table-wrap mt-4">
              <table className="data-table">
                <thead><tr><th>Cliente</th><th>Saldo</th></tr></thead>
                <tbody>
                  {saldos.map((s) => (
                    <tr key={s.cliente}>
                      <td className="font-medium text-slate-900">{s.cliente}</td>
                      <td className="tabular-nums font-bold">{s.pontos} pts</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Movimentos recentes</h3>
            <div className="table-wrap">
              <table className="data-table min-w-[440px]">
                <thead><tr><th>Data</th><th>Cliente</th><th>Motivo</th><th>Pontos</th><th aria-label="Ações" /></tr></thead>
                <tbody>
                  {movimentos.slice(0, 20).map((m) => (
                    <tr key={m.id}>
                      <td>{fmtDate(m.createdAt)}</td>
                      <td className="font-medium text-slate-900">{m.clientName}</td>
                      <td>{m.reason}</td>
                      <td className={`tabular-nums font-bold ${m.points < 0 ? "text-red-600" : "text-emerald-700"}`}>
                        {m.points > 0 ? "+" : ""}{m.points}
                      </td>
                      <td className="text-right">
                        <button className="btn-icon btn-icon-sm" title="Excluir movimento" aria-label="Excluir movimento"
                          onClick={() => setDeleting(m)}><Trash2 size={15} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {movendo && (
        <PontosForm modo={movendo} saldos={saldos} onClose={() => setMovendo(null)}
          onSaved={() => { setMovendo(null); reload(); }} />
      )}
      {deleting && (
        <ConfirmDialog title="Excluir movimento"
          message={`Excluir ${deleting.points > 0 ? "+" : ""}${deleting.points} pts de ${deleting.clientName} (${deleting.reason})? O saldo muda na hora.`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            if (await act(() => remove("loyaltyMovements", deleting.id), "Movimento excluído.")) { setDeleting(null); reload(); }
          }} />
      )}
    </div>
  );
}

function PontosForm({ modo, saldos, onClose, onSaved }: {
  modo: "creditar" | "resgatar"; saldos: { cliente: string; pontos: number }[];
  onClose: () => void; onSaved: () => void;
}) {
  const [clientName, setClientName] = useState("");
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState(modo === "creditar" ? "Atendimento" : "Resgate");
  const [saving, setSaving] = useState(false);
  const saldo = saldos.find((s) => norm(s.cliente) === norm(clientName))?.pontos || 0;
  async function save() {
    const pts = parseInt(points) || 0;
    if (!clientName.trim()) return toast("Selecione o cliente.", "err");
    if (pts <= 0) return toast("Informe a quantidade de pontos.", "err");
    if (!reason.trim()) return toast("Informe o motivo.", "err");
    if (modo === "resgatar" && pts > saldo) {
      return toast(`${clientName} tem ${saldo} pts; não dá para resgatar ${pts}.`, "err");
    }
    setSaving(true);
    const ok = await act(() => create("loyaltyMovements", {
      clientName: clientName.trim(), points: modo === "creditar" ? pts : -pts, reason: reason.trim(),
    }), modo === "creditar" ? "Pontos creditados." : "Pontos resgatados.");
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title={modo === "creditar" ? "Creditar pontos" : "Resgatar pontos"} onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <ClientField value={clientName} onChange={setClientName} required />
        {clientName && <p className="text-sm text-slate-600">Saldo atual: <strong>{saldo} pts</strong></p>}
        <TextField label="Pontos" value={points} onChange={(v) => setPoints(v.replace(/\D/g, ""))} required />
        <TextField label="Motivo" value={reason} onChange={setReason} required
          placeholder={modo === "creditar" ? "Ex.: Limpeza realizada" : "Ex.: Desconto de R$ 50"} />
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Mensalidades no Financeiro                                          */
/* ------------------------------------------------------------------ */
export function MensalidadeContratoOralvidasFin() {
  return (
    <div>
      <ParcelasPanel scope="mensalidade-contrato-oralvidas" party="cliente" defaultKind="Receber"
        agreementName="Oralvidas" createLabel="Nova Mensalidade"
        emptyNote={<>Nenhuma mensalidade Oralvidas lançada. As parcelas nascem da venda do contrato
          (Convênio &gt; Venda Contrato Oralvidas) ou do <strong>Gerar mês</strong> a partir dos
          assinantes abaixo; aqui você baixa e acompanha.</>}
        extraHeader={(reload) => (
          <GerarMesButton assinantesScope="contrato-oralvidas" installmentScope="mensalidade-contrato-oralvidas"
            agreementName="Oralvidas" descriptionPrefix="Mensalidade Contrato Oralvidas" onDone={reload} />
        )} />
      <AssinantesPanel scope="contrato-oralvidas" title="Assinantes Oralvidas (valor = mensalidade)"
        defaultName="Contrato Oralvidas"
        emptyNote="Nenhum assinante Oralvidas. Cadastre aqui quem paga mensalidade fixa para o Gerar mês criar as parcelas; contrato vendido parcelado fica em Convênio > Venda Contrato Oralvidas." />
    </div>
  );
}

export function RecebimentoMensalidadeDentalvidasFin() {
  return (
    <ParcelasPanel scope="cobrancas-dentalvidas"
      filter={(i) => norm(i.description).includes("mensalidade")}
      party="cliente" defaultKind="Receber" agreementName="Dentalvidas"
      createLabel="Nova Mensalidade"
      emptyNote={<>Nenhuma mensalidade Dentalvidas para receber. Gere o mês a partir dos assinantes
        (Convênio &gt; Mensalidades Dentalvidas) e baixe os pagamentos aqui.</>}
      extraHeader={(reload) => (
        <GerarMesButton assinantesScope="mensalidades-dentalvidas" installmentScope="cobrancas-dentalvidas"
          agreementName="Dentalvidas" descriptionPrefix="Mensalidade Dentalvidas" onDone={reload} />
      )} />
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard: fluxo de caixa 30 dias + contas por vencimento           */
/* ------------------------------------------------------------------ */
export function FluxoCaixa() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [accounts, txs, installments] = await Promise.all([
      fetchAll<Account>("financialAccounts"),
      fetchAll<Tx>("financialTransactions"),
      fetchAll<Installment>("installments"),
    ]);
    return { accounts, txs, installments };
  });

  const calc = useMemo(() => {
    if (!data) return null;
    const saldoContas = data.txs
      .filter((t) => t.accountId && isPaid(t) && !isCancelled(t))
      .reduce((s, t) => s + (norm(t.kind) === "receita" ? num(t.amount) : -num(t.amount)), 0)
      + data.installments
        .filter((i) => i.accountId)
        .reduce((s, i) => s + installmentSignedPaidAmount(i), 0);
    type Item = { descricao: string; parte: string; vencimento: string; valor: number; tipo: "receber" | "pagar" };
    const itens: Item[] = [
      ...data.installments.filter(isOpenInstallment).map((i) => ({
        descricao: i.description, parte: i.clientName || i.supplierName || i.agreementName || "—",
        vencimento: String(i.dueDate || "").slice(0, 10), valor: num(i.remainingValue),
        tipo: (i.kind === "Pagar" ? "pagar" : "receber") as "receber" | "pagar",
      })),
      ...data.txs.filter((t) => !isPaid(t) && !isCancelled(t)).map((t) => ({
        descricao: t.description, parte: t.payerPayee || "—",
        vencimento: String(t.dueDate || "").slice(0, 10), valor: num(t.amount),
        tipo: (norm(t.kind) === "despesa" ? "pagar" : "receber") as "receber" | "pagar",
      })),
    ];
    const hoje = today();
    const limite = addMonthsISO(hoje, 1);
    const proximos = itens.filter((i) => i.vencimento && i.vencimento >= hoje && i.vencimento <= limite);
    const vencidos = itens.filter((i) => i.vencimento && i.vencimento < hoje);
    const semanas = Array.from({ length: 5 }, (_, w) => {
      const ini = new Date(Date.parse(hoje) + w * 7 * 86400000).toISOString().slice(0, 10);
      const fim = new Date(Date.parse(hoje) + (w * 7 + 6) * 86400000).toISOString().slice(0, 10);
      const doPeriodo = proximos.filter((i) => i.vencimento >= ini && i.vencimento <= fim);
      return {
        label: `${fmtDate(ini)} a ${fmtDate(fim)}`,
        receber: doPeriodo.filter((i) => i.tipo === "receber").reduce((s, i) => s + i.valor, 0),
        pagar: doPeriodo.filter((i) => i.tipo === "pagar").reduce((s, i) => s + i.valor, 0),
      };
    });
    return { saldoContas, itens, proximos, vencidos, semanas };
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  if (!calc) return null;
  const aReceber30 = calc.proximos.filter((i) => i.tipo === "receber").reduce((s, i) => s + i.valor, 0);
  const aPagar30 = calc.proximos.filter((i) => i.tipo === "pagar").reduce((s, i) => s + i.valor, 0);
  const vencidoTotal = calc.vencidos.reduce((s, i) => s + i.valor, 0);
  const lista = (tipo: "receber" | "pagar") => calc.itens
    .filter((i) => i.tipo === tipo && i.vencimento)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento)).slice(0, 10);

  return (
    <div className="mt-8">
      <h3 className="section-title mb-1">Fluxo de caixa — próximos 30 dias</h3>
      <p className="text-sm text-slate-500 mb-4">
        Parcelas em aberto + lançamentos pendentes, pelo vencimento. Diferente dos Boletos acima,
        que acompanham só as notas/boletos emitidos.
      </p>
      <Kpis items={[
        { label: "Saldo das contas", value: brl(calc.saldoContas), sub: "lançamentos e parcelas pagos vinculados" },
        { label: "A receber em 30 dias", value: brl(aReceber30) },
        { label: "A pagar em 30 dias", value: brl(aPagar30) },
        { label: "Vencido em aberto", value: brl(vencidoTotal), sub: `${calc.vencidos.length} item(ns)`, danger: vencidoTotal > 0 },
      ]} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h4 className="font-semibold text-slate-900 mb-3">Entradas previstas por semana</h4>
          {calc.semanas.every((s) => s.receber === 0)
            ? <EmptyNote>Nenhuma entrada prevista nos próximos 30 dias.</EmptyNote>
            : <Bars items={calc.semanas.map((s) => ({ label: s.label, value: s.receber }))} format={(v) => brl(v)} />}
        </div>
        <div className="card p-5">
          <h4 className="font-semibold text-slate-900 mb-3">Saídas previstas por semana</h4>
          {calc.semanas.every((s) => s.pagar === 0)
            ? <EmptyNote>Nenhuma saída prevista nos próximos 30 dias.</EmptyNote>
            : <Bars items={calc.semanas.map((s) => ({ label: s.label, value: s.pagar }))} format={(v) => brl(v)} />}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(["receber", "pagar"] as const).map((tipo) => (
          <div key={tipo}>
            <h4 className="font-semibold text-slate-900 mb-3">
              Contas a {tipo} por vencimento
            </h4>
            {lista(tipo).length === 0 ? (
              <EmptyNote>Nada a {tipo} em aberto com vencimento.</EmptyNote>
            ) : (
              <div className="table-wrap">
                <table className="data-table min-w-[420px]">
                  <thead><tr><th>Vencimento</th><th>Descrição</th><th>Parte</th><th>Valor</th></tr></thead>
                  <tbody>
                    {lista(tipo).map((i, idx) => {
                      const vencido = i.vencimento < today();
                      return (
                        <tr key={idx} className={vencido ? "bg-red-50/60" : undefined}>
                          <td className={vencido ? "text-red-600 font-semibold" : undefined}>{fmtDate(i.vencimento)}</td>
                          <td className="font-medium text-slate-900">{i.descricao}</td>
                          <td>{i.parte}</td>
                          <td className="tabular-nums font-semibold">{brl(i.valor)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
