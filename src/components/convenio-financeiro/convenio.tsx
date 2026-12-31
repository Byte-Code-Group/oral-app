"use client";
import { useMemo, useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2, UserPlus, FileSignature } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/components/Pagination";
import { brl, fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
  act, create, currentMonth, daysLate, fetchAll, gerarParcelas, inMonth,
  isCancelled, isConvenioText, isDentalvidas, isOpenInstallment, isOverdueInstallment,
  isPaid, mentions, monthLabel, norm, num, remove, today, update,
  type Agreement, type Appointment, type Client, type Installment, type Lead, type Row, type Tx,
} from "./api";
import {
  Bars, ClientField, DateField, EmptyNote, ErrorBox, Kpis, Loading, MoneyField,
  MonthFilter, ReportActions, SelectField, SheetHeader, StatusPill, TextField,
  moneyInput, moneyValue, useLoad,
} from "./ui";
import ParcelasPanel from "./parcelas";
import { AssinantesPanel, GerarMesButton } from "./mensalidades";

/** Telas operacionais do módulo Convênio — tudo calculado dos dados reais. */

type Plan = Row & { name: string; principal: boolean; status: string; agreementId: string };
type Procedure = Row & { name: string; price: unknown; category?: string | null };

const KIND_LABEL: Record<string, string> = {
  O: "O — Operadora", C: "C — Convênio/empresa", P: "P — Particular",
};

/* ------------------------------------------------------------------ */
/* Convênios Receber: o que está em aberto para receber de convênio    */
/* ------------------------------------------------------------------ */
export function ConveniosReceber() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [installments, agreements] = await Promise.all([
      fetchAll<Installment>("installments"),
      fetchAll<Agreement>("agreements"),
    ]);
    return { installments, agreements };
  });
  const [fConvenio, setFConvenio] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [page, setPage] = useState(1);

  const items = useMemo(() => {
    if (!data) return [];
    const fromInstallments = data.installments
      .filter((i) => i.kind !== "Pagar" && isOpenInstallment(i) &&
        (i.agreementName || isConvenioText(i.description)))
      .map((i) => ({
        id: `i-${i.id}`, convenio: i.agreementName || "Convênio (pela descrição)",
        descricao: i.description, cliente: i.clientName || "—",
        vencimento: i.dueDate || "", valor: num(i.remainingValue),
        status: isOverdueInstallment(i) ? "Vencido" : i.status,
      }));
    const fromAgreements = data.agreements
      .filter((a) => a.dueDate && !a.paidDate && !isCancelled(a) && num(a.value) > 0 &&
        // Assinante/contrato vendido já vira parcela: contar os dois duplicaria.
        !["convenios-planos", "mensalidades-dentalvidas", "contrato-oralvidas",
          "venda-contrato-oralvidas", "tratamentos-dentalvidas", "tratamentos-orto-dentalvidas",
          "prospeccao-dentalvidas"].includes(a.sourceBlock || "") && a.sourceBlock !== null)
      .map((a) => ({
        id: `a-${a.id}`, convenio: a.name, descricao: a.notes || "Contrato/mensalidade em aberto",
        cliente: a.clientName || "—", vencimento: a.dueDate || "", valor: num(a.value),
        status: a.dueDate && String(a.dueDate).slice(0, 10) < today() ? "Vencido" : "Pendente",
      }));
    return [...fromInstallments, ...fromAgreements]
      .sort((x, y) => String(x.vencimento || "9999").localeCompare(String(y.vencimento || "9999")));
  }, [data]);

  const convenios = [...new Set(items.map((i) => i.convenio))].sort();
  const filtered = items.filter((i) =>
    (!fConvenio || i.convenio === fConvenio) && (!fStatus || i.status === fStatus));
  const vencidos = filtered.filter((i) => i.status === "Vencido");
  const perPage = 15;

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <Kpis items={[
        { label: "A receber de convênios", value: brl(filtered.reduce((s, i) => s + i.valor, 0)), sub: `${filtered.length} item(ns) em aberto` },
        { label: "Vencido", value: brl(vencidos.reduce((s, i) => s + i.valor, 0)), sub: `${vencidos.length} item(ns) em atraso`, danger: vencidos.length > 0 },
        { label: "A vencer", value: brl(filtered.filter((i) => i.status !== "Vencido").reduce((s, i) => s + i.valor, 0)) },
        { label: "Convênios com saldo", value: String(new Set(filtered.map((i) => i.convenio)).size) },
      ]} />
      <div className="filter-panel grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <SelectField label="Convênio" value={fConvenio} placeholder="Todos" options={convenios}
          onChange={(v) => { setFConvenio(v); setPage(1); }} />
        <SelectField label="Status" value={fStatus} placeholder="Todos" options={["Pendente", "Vencido"]}
          onChange={(v) => { setFStatus(v); setPage(1); }} />
      </div>
      {filtered.length === 0 ? (
        <EmptyNote>
          Nada em aberto para receber de convênio. Esta tela soma as parcelas em aberto com convênio
          informado (mensalidades, contratos e cobranças Dentalvidas/Oralvidas) e os contratos com
          vencimento e sem pagamento. Gere as mensalidades do mês ou venda um contrato para alimentar a lista.
        </EmptyNote>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table min-w-[820px]">
              <thead><tr><th>Convênio</th><th>Descrição</th><th>Cliente</th><th>Vencimento</th><th>Valor em aberto</th><th>Status</th></tr></thead>
              <tbody>
                {filtered.slice((page - 1) * perPage, page * perPage).map((i) => {
                  const late = i.status === "Vencido" ? daysLate(i.vencimento) : 0;
                  return (
                    <tr key={i.id} className={late ? "bg-red-50/60" : undefined}>
                      <td className="font-medium text-slate-900">{i.convenio}</td>
                      <td>{i.descricao}</td>
                      <td>{i.cliente}</td>
                      <td className={late ? "text-red-600 font-semibold" : undefined}>
                        {fmtDate(i.vencimento) || "—"}
                        {late > 0 && <span className="block text-xs">{late} dia(s) de atraso</span>}
                      </td>
                      <td className="tabular-nums font-semibold">{brl(i.valor)}</td>
                      <td><StatusPill status={i.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
            <span>{filtered.length} item(ns) · total {brl(filtered.reduce((s, i) => s + i.valor, 0))}</span>
            <Pagination page={page} totalPages={Math.max(1, Math.ceil(filtered.length / perPage))} onPage={setPage} />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Convênios Planos: cadastro de convênios + planos de cada um         */
/* ------------------------------------------------------------------ */
export function ConveniosPlanos() {
  const { data, loading, error, reload } = useLoad(async () => {
    const [agreements, plans] = await Promise.all([
      fetchAll<Agreement>("agreements", { scope: "convenios-planos" }),
      fetchAll<Plan>("plans"),
    ]);
    return { agreements, plans };
  });
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Agreement | "new" | null>(null);
  const [plansOf, setPlansOf] = useState<Agreement | null>(null);
  const [deleting, setDeleting] = useState<Agreement | null>(null);
  const rows = (data?.agreements || [])
    .filter((a) => !q || norm(`${a.name} ${a.kind}`).includes(norm(q)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const planCount = (id: string) => (data?.plans || []).filter((p) => p.agreementId === id).length;

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <Kpis items={[
        { label: "Convênios cadastrados", value: String(data?.agreements.length || 0) },
        { label: "Ativos", value: String((data?.agreements || []).filter((a) => a.status === "Ativo").length) },
        { label: "Planos cadastrados", value: String(data?.plans.length || 0) },
        { label: "Operadoras (O)", value: String((data?.agreements || []).filter((a) => a.kind === "O").length) },
      ]} />
      <div className="flex flex-wrap gap-2 items-end mb-4">
        <div className="flex-1 min-w-[220px]">
          <TextField label="Buscar convênio" value={q} onChange={setQ} placeholder="Nome do convênio..." />
        </div>
        <button className="btn-primary" onClick={() => setEditing("new")}><Plus size={15} />Novo Convênio</button>
      </div>
      {rows.length === 0 ? (
        <EmptyNote>Nenhum convênio cadastrado. Cadastre operadoras e convênios/empresas aqui; os planos de cada um ficam no botão Planos da linha.</EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[760px]">
            <thead><tr><th>Convênio</th><th>Tipo</th><th>Status</th><th>Valor de referência</th><th>Planos</th><th>Observações</th><th aria-label="Ações" /></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="font-medium text-slate-900">{a.name}</td>
                  <td>{KIND_LABEL[a.kind] || a.kind}</td>
                  <td><StatusPill status={a.status} /></td>
                  <td className="tabular-nums">{num(a.value) ? brl(num(a.value)) : "—"}</td>
                  <td>
                    <button className="btn-ghost !px-3 !py-1 text-sm" onClick={() => setPlansOf(a)}>
                      {planCount(a.id)} plano(s)
                    </button>
                  </td>
                  <td className="text-slate-500">{a.notes || "—"}</td>
                  <td><span className="flex gap-1 justify-end">
                    <button className="btn-icon btn-icon-sm" title="Editar" aria-label="Editar convênio" onClick={() => setEditing(a)}><Pencil size={15} /></button>
                    <button className="btn-icon btn-icon-sm" title="Excluir" aria-label="Excluir convênio" onClick={() => setDeleting(a)}><Trash2 size={15} /></button>
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ConvenioForm row={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {plansOf && (
        <PlanosDrawer agreement={plansOf} plans={(data?.plans || []).filter((p) => p.agreementId === plansOf.id)}
          onClose={() => setPlansOf(null)} onChanged={reload} />
      )}
      {deleting && (
        <ConfirmDialog title="Excluir convênio"
          message={`Excluir "${deleting.name}" e os planos dele? Parcelas e contratos já lançados não são apagados.`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            if (await act(() => remove("agreements", deleting.id), "Convênio excluído.")) { setDeleting(null); reload(); }
          }} />
      )}
    </div>
  );
}

function ConvenioForm({ row, onClose, onSaved }: { row: Agreement | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(row?.name || "");
  const [kind, setKind] = useState(row?.kind || "O");
  const [status, setStatus] = useState(row?.status || "Ativo");
  const [value, setValue] = useState(row ? moneyInput(row.value) : "");
  const [notes, setNotes] = useState(row?.notes || "");
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!name.trim()) return toast("Informe o nome do convênio.", "err");
    setSaving(true);
    const body: Record<string, unknown> = {
      name: name.trim(), kind, status, value: moneyValue(value),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(!row ? { sourceBlock: "convenios-planos" } : {}),
    };
    const ok = await act(() => (row ? update("agreements", row.id, body) : create("agreements", body)),
      row ? "Convênio atualizado." : "Convênio cadastrado.");
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title={row ? "Editar convênio" : "Novo Convênio"} onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <TextField label="Nome" value={name} onChange={setName} required />
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Tipo" value={kind} onChange={setKind} required
            options={[{ value: "O", label: KIND_LABEL.O }, { value: "C", label: KIND_LABEL.C }, { value: "P", label: KIND_LABEL.P }]} />
          <SelectField label="Status" value={status} onChange={setStatus} options={["Ativo", "Inativo"]} required />
        </div>
        <MoneyField label="Valor de referência" value={value} onChange={setValue} />
        <TextField label="Observações" value={notes} onChange={setNotes} />
      </div>
    </Drawer>
  );
}

function PlanosDrawer({ agreement, plans, onClose, onChanged }: {
  agreement: Agreement; plans: Plan[]; onClose: () => void; onChanged: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [principal, setPrincipal] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim()) return toast("Informe o nome do plano.", "err");
    setBusy(true);
    const ok = await act(
      () => editing
        ? update("plans", editing.id, { name: name.trim(), principal })
        : create("plans", { name: name.trim(), principal, status: "Ativo", agreementId: agreement.id }),
      editing ? "Plano atualizado." : "Plano criado."
    );
    setBusy(false);
    if (ok) { setName(""); setPrincipal(false); setEditing(null); await onChanged(); }
  }

  return (
    <Drawer title={`Planos — ${agreement.name}`} subtitle="Planos vinculados a este convênio" onClose={onClose}>
      <div className="space-y-4">
        {plans.length === 0 ? (
          <EmptyNote>Nenhum plano cadastrado para este convênio ainda. Adicione abaixo (ex.: Básico, Executivo, Ortodontia).</EmptyNote>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Plano</th><th>Principal</th><th>Status</th><th aria-label="Ações" /></tr></thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium text-slate-900">{p.name}</td>
                    <td>{p.principal ? "Sim" : "Não"}</td>
                    <td><StatusPill status={p.status} /></td>
                    <td><span className="flex gap-1 justify-end">
                      <button className="btn-icon btn-icon-sm" title="Editar plano" aria-label="Editar plano"
                        onClick={() => { setEditing(p); setName(p.name); setPrincipal(p.principal); }}><Pencil size={15} /></button>
                      <button className="btn-icon btn-icon-sm" title="Excluir plano" aria-label="Excluir plano"
                        disabled={busy}
                        onClick={async () => { if (await act(() => remove("plans", p.id), "Plano excluído.")) await onChanged(); }}>
                        <Trash2 size={15} /></button>
                    </span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <h3 className="font-semibold text-slate-900">{editing ? "Editar plano" : "Novo plano"}</h3>
          <TextField label="Nome do plano" value={name} onChange={setName} required />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={principal} onChange={(e) => setPrincipal(e.target.checked)} />
            Plano principal deste convênio
          </label>
          <div className="flex gap-2">
            {editing && <button className="btn-ghost" onClick={() => { setEditing(null); setName(""); setPrincipal(false); }}>Cancelar edição</button>}
            <button className="btn-primary flex-1" disabled={busy} onClick={save}>
              {editing ? "Salvar plano" : "Adicionar plano"}
            </button>
          </div>
        </div>
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Contrato Oralvidas / Venda Contrato Oralvidas                       */
/* ------------------------------------------------------------------ */
export function ContratosOralvidas({ venda }: { venda: boolean }) {
  const scope = venda ? "venda-contrato-oralvidas" : "contrato-oralvidas";
  const { data, loading, error, reload } = useLoad(async () => {
    const [contratos, parcelas] = await Promise.all([
      fetchAll<Agreement>("agreements", { scope }),
      fetchAll<Installment>("installments", { scope: "mensalidade-contrato-oralvidas" }),
    ]);
    return { contratos, parcelas };
  }, [scope]);
  const [editing, setEditing] = useState<Agreement | "new" | null>(null);
  const [deleting, setDeleting] = useState<Agreement | null>(null);
  const rows = (data?.contratos || []).slice()
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const parcelasDoCliente = (name?: string | null) =>
    (data?.parcelas || []).filter((p) => norm(p.clientName) === norm(name));

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <Kpis items={[
        { label: venda ? "Contratos vendidos" : "Contratos", value: String(rows.length) },
        { label: "Valor total contratado", value: brl(rows.reduce((s, a) => s + num(a.value), 0)) },
        { label: "Ativos", value: String(rows.filter((a) => a.status === "Ativo").length) },
        { label: "Parcelas em aberto", value: brl((data?.parcelas || []).filter(isOpenInstallment).reduce((s, p) => s + num(p.remainingValue), 0)) },
      ]} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setEditing("new")}>
          <Plus size={15} />{venda ? "Vender contrato" : "Novo contrato"}
        </button>
      </div>
      {rows.length === 0 ? (
        <EmptyNote>
          {venda
            ? "Nenhuma venda de contrato Oralvidas registrada. Ao vender, o sistema gera as parcelas mensais do cliente automaticamente (elas aparecem em Financeiro > Mensalidade Contrato Oralvidas)."
            : "Nenhum contrato Oralvidas cadastrado. Cadastre o contrato com cliente, valor e vencimento; as vendas com parcelas ficam em Venda Contrato Oralvidas."}
        </EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[860px]">
            <thead><tr><th>Cliente</th><th>Contrato</th><th>Valor</th><th>Vencimento</th><th>Parcelas</th><th>Status</th><th>Observações</th><th aria-label="Ações" /></tr></thead>
            <tbody>
              {rows.map((a) => {
                const ps = parcelasDoCliente(a.clientName);
                return (
                  <tr key={a.id}>
                    <td className="font-medium text-slate-900">{a.clientName || "—"}</td>
                    <td>{a.name}</td>
                    <td className="tabular-nums">{brl(num(a.value))}</td>
                    <td>{fmtDate(a.dueDate) || "—"}{a.paidDate && <span className="block text-xs text-slate-500">Pago em {fmtDate(a.paidDate)}</span>}</td>
                    <td>{ps.length ? `${ps.filter((p) => !isOpenInstallment(p)).length}/${ps.length} baixadas` : "—"}</td>
                    <td><StatusPill status={a.status} /></td>
                    <td className="text-slate-500">{a.notes || "—"}</td>
                    <td><span className="flex gap-1 justify-end">
                      <button className="btn-icon btn-icon-sm" title="Editar" aria-label="Editar contrato" onClick={() => setEditing(a)}><Pencil size={15} /></button>
                      <button className="btn-icon btn-icon-sm" title="Excluir" aria-label="Excluir contrato" onClick={() => setDeleting(a)}><Trash2 size={15} /></button>
                    </span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ContratoForm row={editing === "new" ? null : editing} scope={scope} venda={venda}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
      {deleting && (
        <ConfirmDialog title="Excluir contrato"
          message={`Excluir o contrato de ${deleting.clientName || deleting.name}? As parcelas já geradas continuam existindo.`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            if (await act(() => remove("agreements", deleting.id), "Contrato excluído.")) { setDeleting(null); reload(); }
          }} />
      )}
    </div>
  );
}

function ContratoForm({ row, scope, venda, onClose, onSaved }: {
  row: Agreement | null; scope: string; venda: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [clientName, setClientName] = useState(row?.clientName || "");
  const [name, setName] = useState(row?.name || "Contrato Oralvidas");
  const [value, setValue] = useState(row ? moneyInput(row.value) : "");
  const [parcelas, setParcelas] = useState("12");
  const [dueDate, setDueDate] = useState(String(row?.dueDate || "").slice(0, 10) || today());
  const [status, setStatus] = useState(row?.status || "Ativo");
  const [notes, setNotes] = useState(row?.notes || "");
  const [saving, setSaving] = useState(false);
  const n = Math.max(1, Math.min(60, parseInt(parcelas) || 1));

  async function save() {
    if (!clientName.trim()) return toast("Selecione o cliente.", "err");
    if (moneyValue(value) <= 0) return toast("Informe o valor do contrato.", "err");
    if (!dueDate) return toast("Informe o vencimento.", "err");
    setSaving(true);
    const ok = await act(async () => {
      const body: Record<string, unknown> = {
        name: name.trim() || "Contrato Oralvidas", kind: "C", status,
        clientName: clientName.trim(), value: moneyValue(value), dueDate,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(!row ? { sourceBlock: scope } : {}),
      };
      if (row) return update("agreements", row.id, body);
      const contrato = await create("agreements", body);
      if (venda) {
        await gerarParcelas({
          description: `Mensalidade Contrato Oralvidas — ${clientName.trim()}`,
          total: moneyValue(value), parcelas: n, firstDue: dueDate, kind: "Receber",
          clientName: clientName.trim(), agreementName: "Oralvidas",
          sourceBlock: "mensalidade-contrato-oralvidas",
        });
      }
      return contrato;
    }, venda && !row ? `Contrato vendido e ${n} parcela(s) gerada(s).` : row ? "Contrato atualizado." : "Contrato cadastrado.");
    setSaving(false);
    if (ok) onSaved();
  }

  return (
    <Drawer title={row ? "Editar contrato" : venda ? "Vender contrato Oralvidas" : "Novo contrato Oralvidas"}
      subtitle={venda && !row ? "Salvar gera as parcelas mensais do cliente" : undefined}
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <ClientField value={clientName} onChange={setClientName} required />
        <TextField label="Contrato" value={name} onChange={setName} />
        <div className="grid grid-cols-2 gap-3">
          <MoneyField label="Valor total" value={value} onChange={setValue} required />
          {venda && !row
            ? <TextField label="Nº de parcelas" value={parcelas} onChange={(v) => setParcelas(v.replace(/\D/g, ""))} required />
            : <SelectField label="Status" value={status} onChange={setStatus} options={["Ativo", "Inativo"]} required />}
        </div>
        {venda && !row && (
          <SelectField label="Status" value={status} onChange={setStatus} options={["Ativo", "Inativo"]} required />
        )}
        <DateField label={venda ? "Primeiro vencimento" : "Vencimento"} value={dueDate} onChange={setDueDate} required />
        <TextField label="Observações" value={notes} onChange={setNotes} />
        {venda && !row && moneyValue(value) > 0 && (
          <p className="text-sm text-slate-600 bg-slate-50 rounded-card px-4 py-3">
            Serão geradas {n} parcela(s) de aproximadamente <strong>{brl(moneyValue(value) / n)}</strong>,
            visíveis em Financeiro &gt; Mensalidade Contrato Oralvidas.
          </p>
        )}
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Mensalidades Dentalvidas                                            */
/* ------------------------------------------------------------------ */
export function MensalidadesDentalvidas() {
  return (
    <div>
      <ParcelasPanel
        scope="cobrancas-dentalvidas"
        filter={(i) => mentions(i.description, "mensalidade")}
        party="cliente" defaultKind="Receber" agreementName="Dentalvidas"
        createLabel="Nova Mensalidade"
        emptyNote={<>Nenhuma mensalidade Dentalvidas lançada. Cadastre os assinantes abaixo e clique em
          <strong> Gerar mês</strong> para criar a parcela de cada um na competência, ou lance uma mensalidade avulsa.</>}
        extraHeader={(reload) => (
          <GerarMesButton assinantesScope="mensalidades-dentalvidas" installmentScope="cobrancas-dentalvidas"
            agreementName="Dentalvidas" descriptionPrefix="Mensalidade Dentalvidas" onDone={reload} />
        )}
      />
      <AssinantesPanel scope="mensalidades-dentalvidas" title="Assinantes Dentalvidas"
        defaultName="Plano Dentalvidas"
        emptyNote="Nenhum assinante cadastrado. O assinante guarda cliente, valor mensal e dia de vencimento — é dele que o Gerar mês cria as parcelas." />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tratamentos Dentalvidas / Orto                                      */
/* ------------------------------------------------------------------ */
export function TratamentosDentalvidas({ orto }: { orto: boolean }) {
  const scope = orto ? "tratamentos-orto-dentalvidas" : "tratamentos-dentalvidas";
  const [month, setMonth] = useState(currentMonth());
  const [manual, setManual] = useState(false);
  const { data, loading, error, reload } = useLoad(async () => {
    const [appointments, clients, procedures, manuais] = await Promise.all([
      fetchAll<Appointment>("appointments"),
      fetchAll<Client>("clients"),
      fetchAll<Procedure>("procedures"),
      fetchAll<Agreement>("agreements", { scope }),
    ]);
    return { appointments, clients, procedures, manuais };
  }, [scope]);

  const rows = useMemo(() => {
    if (!data) return [];
    const clientById = new Map(data.clients.map((c) => [c.id, c]));
    const priceByName = new Map(data.procedures.map((p) => [norm(p.name), num(p.price)]));
    const isOrto = (a: Appointment) => mentions(`${a.specialty || ""} ${a.procedureName || ""}`, "orto");
    const fromAgenda = data.appointments
      .filter((a) => inMonth(a.date, month))
      .filter((a) => {
        const client = a.clientId ? clientById.get(a.clientId) : undefined;
        const convenio = isDentalvidas(client?.agreement) || isConvenioText(a.notes, a.procedureName);
        return convenio && (orto ? isOrto(a) : true);
      })
      .map((a) => {
        const client = a.clientId ? clientById.get(a.clientId) : undefined;
        return {
          id: `a-${a.id}`, data: String(a.date).slice(0, 10), cliente: client?.name || "—",
          procedimento: a.procedureName || a.specialty || "—", status: a.status,
          valor: priceByName.get(norm(a.procedureName)) || 0, origem: "Agenda",
        };
      });
    const fromManual = data.manuais
      .filter((a) => inMonth(a.dueDate || a.createdAt, month))
      .map((a) => ({
        id: `m-${a.id}`, data: String(a.dueDate || a.createdAt || "").slice(0, 10),
        cliente: a.clientName || "—", procedimento: a.name, status: a.status,
        valor: num(a.value), origem: "Lançamento manual",
      }));
    return [...fromAgenda, ...fromManual].sort((x, y) => x.data.localeCompare(y.data));
  }, [data, month, orto]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  const atendidos = rows.filter((r) => norm(r.status).startsWith("atendido"));

  return (
    <div>
      <Kpis items={[
        { label: `Tratamentos em ${monthLabel(month)}`, value: String(rows.length) },
        { label: "Atendidos", value: String(atendidos.length) },
        { label: "Valor dos procedimentos", value: brl(rows.reduce((s, r) => s + r.valor, 0)), sub: "preço de tabela do procedimento" },
        { label: "Valor atendido", value: brl(atendidos.reduce((s, r) => s + r.valor, 0)) },
      ]} />
      <div className="flex flex-wrap gap-2 items-end mb-4">
        <div className="w-44"><MonthFilter value={month} onChange={setMonth} /></div>
        <span className="flex-1" />
        <button className="btn-primary" onClick={() => setManual(true)}>
          <Plus size={15} />Lançar tratamento
        </button>
      </div>
      {rows.length === 0 ? (
        <EmptyNote>
          Nenhum tratamento{orto ? " de ortodontia" : ""} Dentalvidas em {monthLabel(month)}. A lista vem da
          Agenda: agendamentos de clientes com convênio Dentalvidas no cadastro{orto ? " e procedimento/especialidade de ortodontia" : ""},
          com o valor de tabela do procedimento. Sem agenda, use <strong>Lançar tratamento</strong> para registrar manualmente.
        </EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[780px]">
            <thead><tr><th>Data</th><th>Cliente</th><th>Procedimento</th><th>Status</th><th>Valor (tabela)</th><th>Origem</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{fmtDate(r.data)}</td>
                  <td className="font-medium text-slate-900">{r.cliente}</td>
                  <td>{r.procedimento}</td>
                  <td><StatusPill status={r.status} /></td>
                  <td className="tabular-nums">{r.valor ? brl(r.valor) : "—"}</td>
                  <td className="text-slate-500">{r.origem}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {manual && (
        <TratamentoManualForm scope={scope} orto={orto} onClose={() => setManual(false)}
          onSaved={() => { setManual(false); reload(); }} />
      )}
    </div>
  );
}

function TratamentoManualForm({ scope, orto, onClose, onSaved }: {
  scope: string; orto: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [clientName, setClientName] = useState("");
  const [name, setName] = useState(orto ? "Manutenção ortodôntica" : "");
  const [value, setValue] = useState("");
  const [dueDate, setDueDate] = useState(today());
  const [status, setStatus] = useState("Atendido");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!clientName.trim()) return toast("Selecione o cliente.", "err");
    if (!name.trim()) return toast("Informe o procedimento.", "err");
    setSaving(true);
    const ok = await act(() => create("agreements", {
      name: name.trim(), kind: "C", status, clientName: clientName.trim(),
      value: moneyValue(value), dueDate, sourceBlock: scope,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    }), "Tratamento lançado.");
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title="Lançar tratamento" subtitle="Registro manual, para quando não veio da Agenda"
      onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <ClientField value={clientName} onChange={setClientName} required />
        <TextField label="Procedimento" value={name} onChange={setName} required />
        <div className="grid grid-cols-2 gap-3">
          <MoneyField label="Valor" value={value} onChange={setValue} />
          <SelectField label="Status" value={status} onChange={setStatus}
            options={["Atendido", "Agendado", "Confirmado", "Falta", "Cancelado"]} required />
        </div>
        <DateField label="Data" value={dueDate} onChange={setDueDate} required />
        <TextField label="Observações" value={notes} onChange={setNotes} />
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Relatórios Dentalvidas (calculados, imprimíveis, CSV)               */
/* ------------------------------------------------------------------ */
type ReportKind = "recebimentos" | "pagamentos" | "geral" | "mensalidades-clinica" | "limpeza";

export function RelatorioDentalvidas({ kind }: { kind: ReportKind }) {
  const [month, setMonth] = useState(currentMonth());
  const sheetRef = useRef<HTMLDivElement>(null);
  const { data, loading, error, reload } = useLoad(async () => {
    const [installments, txs, agreements, appointments, clients, procedures] = await Promise.all([
      fetchAll<Installment>("installments"),
      fetchAll<Tx>("financialTransactions"),
      fetchAll<Agreement>("agreements"),
      fetchAll<Appointment>("appointments"),
      fetchAll<Client>("clients"),
      fetchAll<Procedure>("procedures"),
    ]);
    return { installments, txs, agreements, appointments, clients, procedures };
  });

  const report = useMemo(() => {
    if (!data) return null;
    const { installments, txs, agreements } = data;
    const dentalInst = installments.filter((i) =>
      isDentalvidas(i.agreementName, i.description) || i.sourceBlock === "cobrancas-dentalvidas");
    const dentalTx = txs.filter((t) => isDentalvidas(t.description, t.payerPayee, t.category) ||
      t.sourceBlock === "recebimento-mensalidade-dentalvidas");
    const dentalAgr = agreements.filter((a) =>
      isDentalvidas(a.name) || ["mensalidades-dentalvidas", "tratamentos-dentalvidas", "tratamentos-orto-dentalvidas"].includes(a.sourceBlock || ""));

    if (kind === "recebimentos" || kind === "pagamentos") {
      const receber = kind === "recebimentos";
      const rows = [
        ...dentalInst
          .filter((i) => (receber ? i.kind !== "Pagar" : i.kind === "Pagar") && isPaid(i) && inMonth(i.paidDate, month))
          .map((i) => ({
            data: String(i.paidDate).slice(0, 10), descricao: i.description,
            parte: i.clientName || i.supplierName || "—", valor: num(i.totalValue),
          })),
        ...dentalTx
          .filter((t) => (receber ? norm(t.kind) === "receita" : norm(t.kind) === "despesa") &&
            isPaid(t) && inMonth(t.paidDate, month))
          .map((t) => ({
            data: String(t.paidDate).slice(0, 10), descricao: t.description,
            parte: t.payerPayee || "—", valor: num(t.amount),
          })),
        ...(receber ? dentalAgr
          .filter((a) => a.paidDate && inMonth(a.paidDate, month) && num(a.value) > 0)
          .map((a) => ({
            data: String(a.paidDate).slice(0, 10), descricao: a.name,
            parte: a.clientName || "—", valor: num(a.value),
          })) : []),
      ].sort((x, y) => x.data.localeCompare(y.data));
      const aberto = dentalInst.filter((i) =>
        (receber ? i.kind !== "Pagar" : i.kind === "Pagar") && isOpenInstallment(i));
      return {
        title: receber ? "Relatório Recebimentos Dentalvidas" : "Relatório Pagamentos Dentalvidas",
        headers: ["Data", "Descrição", receber ? "Cliente" : "Fornecedor/parte", "Valor"],
        rows: rows.map((r) => [fmtDate(r.data), r.descricao, r.parte, brl(r.valor)]),
        csvRows: rows.map((r) => [fmtDate(r.data), r.descricao, r.parte, r.valor.toFixed(2).replace(".", ",")]),
        total: rows.reduce((s, r) => s + r.valor, 0),
        kpis: [
          { label: receber ? `Recebido em ${monthLabel(month)}` : `Pago em ${monthLabel(month)}`, value: brl(rows.reduce((s, r) => s + r.valor, 0)), sub: `${rows.length} lançamento(s)` },
          { label: receber ? "A receber (aberto)" : "A pagar (aberto)", value: brl(aberto.reduce((s, i) => s + num(i.remainingValue), 0)), sub: `${aberto.length} parcela(s)` },
          { label: "Vencido em aberto", value: brl(aberto.filter(isOverdueInstallment).reduce((s, i) => s + num(i.remainingValue), 0)), danger: aberto.some(isOverdueInstallment) },
          { label: "Ticket médio do mês", value: rows.length ? brl(rows.reduce((s, r) => s + r.valor, 0) / rows.length) : "—" },
        ],
        empty: receber
          ? `Nenhum recebimento Dentalvidas baixado em ${monthLabel(month)}. O relatório soma parcelas Dentalvidas pagas no mês, lançamentos de receita do Dentalvidas pagos e contratos/mensalidades com data de pagamento no mês. Baixe uma mensalidade para ela aparecer aqui.`
          : `Nenhum pagamento Dentalvidas baixado em ${monthLabel(month)}. O relatório soma parcelas a pagar do Dentalvidas baixadas no mês e lançamentos de despesa do Dentalvidas pagos. Lance a despesa em Financeiro > Vendas Pag Todos citando Dentalvidas, ou crie parcela a pagar em Cobranças Dentalvidas.`,
      };
    }

    if (kind === "geral") {
      const byConvenio = new Map<string, { recebido: number; aberto: number; vencido: number; qtd: number }>();
      const bucket = (name: string) => {
        const key = name || "Dentalvidas";
        if (!byConvenio.has(key)) byConvenio.set(key, { recebido: 0, aberto: 0, vencido: 0, qtd: 0 });
        return byConvenio.get(key)!;
      };
      for (const i of installments.filter((x) => x.agreementName || isConvenioText(x.description))) {
        const b = bucket(i.agreementName || "Convênio (pela descrição)");
        b.qtd++;
        if (isPaid(i) && inMonth(i.paidDate, month) && i.kind !== "Pagar") b.recebido += num(i.totalValue);
        if (isOpenInstallment(i) && i.kind !== "Pagar") {
          b.aberto += num(i.remainingValue);
          if (isOverdueInstallment(i)) b.vencido += num(i.remainingValue);
        }
      }
      const rows = [...byConvenio.entries()].sort((a, b) => b[1].aberto - a[1].aberto);
      return {
        title: "Relatório Geral Dentalvidas",
        headers: ["Convênio", `Recebido em ${monthLabel(month)}`, "A receber (aberto)", "Vencido", "Parcelas"],
        rows: rows.map(([name, b]) => [name, brl(b.recebido), brl(b.aberto), brl(b.vencido), String(b.qtd)]),
        csvRows: rows.map(([name, b]) => [name, b.recebido.toFixed(2).replace(".", ","), b.aberto.toFixed(2).replace(".", ","), b.vencido.toFixed(2).replace(".", ","), b.qtd]),
        total: rows.reduce((s, [, b]) => s + b.recebido, 0),
        kpis: [
          { label: `Recebido em ${monthLabel(month)}`, value: brl(rows.reduce((s, [, b]) => s + b.recebido, 0)) },
          { label: "A receber (aberto)", value: brl(rows.reduce((s, [, b]) => s + b.aberto, 0)) },
          { label: "Vencido", value: brl(rows.reduce((s, [, b]) => s + b.vencido, 0)), danger: rows.some(([, b]) => b.vencido > 0) },
          { label: "Convênios com movimento", value: String(rows.length) },
        ],
        empty: "Nenhuma parcela de convênio encontrada. O resumo agrupa por convênio as parcelas com convênio informado: recebido no mês, aberto e vencido. Gere mensalidades ou venda um contrato para começar.",
      };
    }

    if (kind === "mensalidades-clinica") {
      const rows = dentalInst
        .filter((i) => mentions(i.description, "mensalidade") && inMonth(i.dueDate, month))
        .sort((a, b) => String(a.clientName || "").localeCompare(String(b.clientName || "")));
      const pagas = rows.filter(isPaid);
      return {
        title: "Relatório Recebimento Mensalidades Dentalvidas Clínica",
        headers: ["Cliente", "Descrição", "Vencimento", "Valor", "Restante", "Status", "Pagamento"],
        rows: rows.map((i) => [
          i.clientName || "—", i.description, fmtDate(i.dueDate) || "—", brl(num(i.totalValue)),
          brl(num(i.remainingValue)), isOverdueInstallment(i) ? "Vencido" : i.status, fmtDate(i.paidDate) || "—",
        ]),
        csvRows: rows.map((i) => [
          i.clientName || "", i.description, fmtDate(i.dueDate), num(i.totalValue).toFixed(2).replace(".", ","),
          num(i.remainingValue).toFixed(2).replace(".", ","), i.status, fmtDate(i.paidDate),
        ]),
        total: pagas.reduce((s, i) => s + num(i.totalValue), 0),
        kpis: [
          { label: `Mensalidades de ${monthLabel(month)}`, value: String(rows.length), sub: "nesta clínica (unidade da sessão)" },
          { label: "Recebido", value: brl(pagas.reduce((s, i) => s + num(i.totalValue), 0)), sub: `${pagas.length} paga(s)` },
          { label: "A receber", value: brl(rows.filter(isOpenInstallment).reduce((s, i) => s + num(i.remainingValue), 0)) },
          { label: "Inadimplentes no mês", value: String(rows.filter(isOverdueInstallment).length), danger: rows.some(isOverdueInstallment) },
        ],
        empty: `Nenhuma mensalidade Dentalvidas com vencimento em ${monthLabel(month)} nesta clínica. Gere o mês em Mensalidades Dentalvidas para alimentar este relatório.`,
      };
    }

    // Limpeza bonificada
    const clientById = new Map(data.clients.map((c) => [c.id, c]));
    const priceByName = new Map(data.procedures.map((p) => [norm(p.name), num(p.price)]));
    const fromAgenda = data.appointments
      .filter((a) => inMonth(a.date, month) && mentions(a.procedureName, "limpeza", "profilaxia"))
      .map((a) => ({
        data: String(a.date).slice(0, 10),
        cliente: (a.clientId && clientById.get(a.clientId)?.name) || "—",
        procedimento: a.procedureName || "Limpeza",
        tabela: priceByName.get(norm(a.procedureName)) || 0,
        status: a.status,
      }));
    const fromManual = agreements
      .filter((a) => mentions(a.name, "limpeza", "profilaxia") && inMonth(a.dueDate || a.createdAt, month))
      .map((a) => ({
        data: String(a.dueDate || a.createdAt || "").slice(0, 10),
        cliente: a.clientName || "—", procedimento: a.name,
        tabela: num(a.value), status: a.status,
      }));
    const rows = [...fromAgenda, ...fromManual].sort((x, y) => x.data.localeCompare(y.data));
    return {
      title: "Relatório Limpeza Bonificada Dentalvidas",
      headers: ["Data", "Cliente", "Procedimento", "Valor de tabela", "Cobrado do paciente", "Bonificado", "Status"],
      rows: rows.map((r) => [fmtDate(r.data), r.cliente, r.procedimento, brl(r.tabela), brl(0), brl(r.tabela), r.status]),
      csvRows: rows.map((r) => [fmtDate(r.data), r.cliente, r.procedimento, r.tabela.toFixed(2).replace(".", ","), "0,00", r.tabela.toFixed(2).replace(".", ","), r.status]),
      total: rows.reduce((s, r) => s + r.tabela, 0),
      kpis: [
        { label: `Limpezas bonificadas em ${monthLabel(month)}`, value: String(rows.length) },
        { label: "Valor bonificado (tabela)", value: brl(rows.reduce((s, r) => s + r.tabela, 0)) },
        { label: "Cobrado do paciente", value: brl(0), sub: "bonificação = cobrança zerada" },
        { label: "Atendidas", value: String(rows.filter((r) => norm(r.status).startsWith("atendido")).length) },
      ],
      empty: `Nenhuma limpeza/profilaxia registrada em ${monthLabel(month)}. A regra: agendamento com procedimento de limpeza (ou profilaxia) entra aqui como bonificado — valor de tabela do procedimento, cobrança do paciente zerada. Agende a limpeza na Agenda ou lance o tratamento em Tratamentos Dentalvidas.`,
    };
  }, [data, kind, month]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  if (!report) return null;

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-end mb-4 no-print">
        <div className="w-44"><MonthFilter value={month} onChange={setMonth} /></div>
        <span className="flex-1" />
        <ReportActions title={report.title} sheetRef={sheetRef}
          csvName={`${norm(report.title).replace(/\s+/g, "-")}-${month}.csv`}
          headers={report.headers} rows={report.csvRows} />
      </div>
      <Kpis items={report.kpis} />
      {report.rows.length === 0 ? <EmptyNote>{report.empty}</EmptyNote> : (
        <div ref={sheetRef} className="print-area card p-6 sm:p-8">
          <SheetHeader title={report.title} subtitle={`Competência ${monthLabel(month)}`} />
          <div className="table-wrap">
            <table className="data-table min-w-[720px]">
              <thead><tr>{report.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {report.rows.map((r, idx) => (
                  <tr key={idx}>{r.map((c, j) => <td key={j} className={j === 0 ? "font-medium text-slate-900" : "tabular-nums"}>{c}</td>)}</tr>
                ))}
              </tbody>
              <tfoot><tr>
                <td colSpan={report.headers.length - 1} className="font-bold">Total</td>
                <td className="font-bold tabular-nums">{brl(report.total)}</td>
              </tr></tfoot>
            </table>
          </div>
          <p className="text-xs text-slate-500 mt-3">{report.rows.length} registro(s) · calculado dos lançamentos e parcelas reais do sistema.</p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Prospecção Dentalvidas                                              */
/* ------------------------------------------------------------------ */
export function ProspeccaoDentalvidas() {
  const { data, loading, error, reload } = useLoad(() => fetchAll<Lead>("leads"));
  const [creating, setCreating] = useState(false);
  const [converting, setConverting] = useState<Lead | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const rows = (data || [])
    .filter((l) => isConvenioText(l.origin, l.interest, l.notes) ||
      mentions(l.origin, "projeto empresa", "parceria"))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  async function converterCliente(lead: Lead) {
    setBusyId(lead.id);
    const ok = await act(async () => {
      const client = await clienteDoLead(lead);
      await update("leads", lead.id, { status: "Convertido", convertedClientId: client.id });
    }, `${lead.name} virou cliente.`);
    setBusyId(null);
    if (ok) reload();
  }

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div>
      <Kpis items={[
        { label: "Leads de convênio", value: String(rows.length) },
        { label: "Novos", value: String(rows.filter((l) => l.status === "Novo").length) },
        { label: "Em atendimento/agendados", value: String(rows.filter((l) => ["Em atendimento", "Agendado"].includes(l.status)).length) },
        { label: "Convertidos", value: String(rows.filter((l) => l.status === "Convertido").length) },
      ]} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={15} />Novo lead de prospecção</button>
      </div>
      {rows.length === 0 ? (
        <EmptyNote>
          Nenhum lead de prospecção de convênio. Entram aqui os leads com origem de parceria/projeto
          empresa ou interesse em convênio (captados em Captação/CRM), e os criados nesta tela.
          Converter cria o cliente de verdade ou o contrato de mensalidade Dentalvidas.
        </EmptyNote>
      ) : (
        <div className="table-wrap">
          <table className="data-table min-w-[820px]">
            <thead><tr><th>Nome</th><th>Telefone</th><th>Origem</th><th>Interesse</th><th>Status</th><th>Cadastro</th><th aria-label="Ações" /></tr></thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id}>
                  <td className="font-medium text-slate-900">{l.name}</td>
                  <td>{l.phone || "—"}</td>
                  <td>{l.origin || "—"}</td>
                  <td>{l.interest || "—"}</td>
                  <td><StatusPill status={l.status} /></td>
                  <td>{fmtDate(l.createdAt)}</td>
                  <td><span className="flex gap-1 justify-end">
                    {l.status !== "Convertido" && (
                      <>
                        <button className="btn-ghost !px-3 !py-1 text-sm" disabled={busyId === l.id}
                          onClick={() => converterCliente(l)}>
                          <UserPlus size={14} />Virar cliente
                        </button>
                        <button className="btn-ghost !px-3 !py-1 text-sm" disabled={busyId === l.id}
                          onClick={() => setConverting(l)}>
                          <FileSignature size={14} />Virar contrato
                        </button>
                      </>
                    )}
                  </span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {creating && <LeadProspeccaoForm onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); }} />}
      {converting && (
        <ConverterContratoForm lead={converting} onClose={() => setConverting(null)}
          onSaved={() => { setConverting(null); reload(); }} />
      )}
    </div>
  );
}

/** Cliente do lead: reaproveita cadastro com o mesmo nome, sem duplicar. */
async function clienteDoLead(lead: Lead) {
  const existentes = await fetchAll<Client>("clients", { q: lead.name });
  const existente = existentes.find((c) => norm(c.name) === norm(lead.name));
  if (existente) return existente;
  return create("clients", {
    name: lead.name, ...(lead.phone ? { phone: lead.phone } : {}),
    agreement: "Dentalvidas", origin: lead.origin || "Prospecção Dentalvidas",
  });
}

function LeadProspeccaoForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [origin, setOrigin] = useState("Projeto empresa (Convênio)");
  const [interest, setInterest] = useState("Convênio Dentalvidas");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!name.trim()) return toast("Informe o nome.", "err");
    setSaving(true);
    const ok = await act(() => create("leads", {
      name: name.trim(), status: "Novo", origin, interest,
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    }), "Lead de prospecção criado.");
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title="Novo lead de prospecção" onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Salvar</button></div>}>
      <div className="space-y-4">
        <TextField label="Nome" value={name} onChange={setName} required />
        <TextField label="Telefone/WhatsApp" value={phone} onChange={setPhone} />
        <SelectField label="Origem" value={origin} onChange={setOrigin} allowCustom
          options={["Projeto empresa (Convênio)", "Parceria (Urna)", "Indicação (Cap. Interna)", "Panfletagem", "Instagram", "Site"]} />
        <TextField label="Interesse" value={interest} onChange={setInterest} />
        <TextField label="Observações" value={notes} onChange={setNotes} />
      </div>
    </Drawer>
  );
}

function ConverterContratoForm({ lead, onClose, onSaved }: {
  lead: Lead; onClose: () => void; onSaved: () => void;
}) {
  const [value, setValue] = useState("");
  const [dueDate, setDueDate] = useState(today());
  const [saving, setSaving] = useState(false);
  async function save() {
    if (moneyValue(value) <= 0) return toast("Informe o valor mensal do contrato.", "err");
    setSaving(true);
    const ok = await act(async () => {
      const client = await clienteDoLead(lead);
      await create("agreements", {
        name: "Plano Dentalvidas", kind: "C", status: "Ativo", clientName: lead.name,
        value: moneyValue(value), dueDate, sourceBlock: "mensalidades-dentalvidas",
        notes: "Convertido da prospecção",
      });
      await update("leads", lead.id, { status: "Convertido", convertedClientId: client.id });
    }, `${lead.name} virou cliente e assinante Dentalvidas.`);
    setSaving(false);
    if (ok) onSaved();
  }
  return (
    <Drawer title="Converter em contrato" subtitle={lead.name} onClose={onClose}
      footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" disabled={saving} onClick={save}>Converter</button></div>}>
      <div className="space-y-4">
        <MoneyField label="Valor mensal" value={value} onChange={setValue} required />
        <DateField label="Primeiro vencimento" value={dueDate} onChange={setDueDate} required />
        <p className="text-sm text-slate-600">
          Cria o cliente, cadastra como assinante Dentalvidas (entra no Gerar mês de
          Mensalidades Dentalvidas) e marca o lead como Convertido.
        </p>
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* Indicadores Plano Dentalvidas                                       */
/* ------------------------------------------------------------------ */
export function IndicadoresDentalvidas() {
  const [month, setMonth] = useState(currentMonth());
  const { data, loading, error, reload } = useLoad(async () => {
    const [installments, agreements, appointments, clients] = await Promise.all([
      fetchAll<Installment>("installments"),
      fetchAll<Agreement>("agreements"),
      fetchAll<Appointment>("appointments"),
      fetchAll<Client>("clients"),
    ]);
    return { installments, agreements, appointments, clients };
  });

  const calc = useMemo(() => {
    if (!data) return null;
    const dental = data.installments.filter((i) =>
      i.kind !== "Pagar" && (isDentalvidas(i.agreementName, i.description) || i.sourceBlock === "cobrancas-dentalvidas"));
    const assinantes = data.agreements.filter((a) => a.sourceBlock === "mensalidades-dentalvidas");
    const ativos = assinantes.filter((a) => a.status === "Ativo").length;
    const recebidoMes = dental.filter((i) => isPaid(i) && inMonth(i.paidDate, month));
    const aberto = dental.filter(isOpenInstallment);
    const vencido = dental.filter(isOverdueInstallment);
    const totalAberto = aberto.reduce((s, i) => s + num(i.remainingValue), 0);
    const totalVencido = vencido.reduce((s, i) => s + num(i.remainingValue), 0);
    const clientById = new Map(data.clients.map((c) => [c.id, c]));
    const tratamentos = data.appointments.filter((a) =>
      inMonth(a.date, month) && norm(a.status).startsWith("atendido") &&
      isDentalvidas(a.clientId ? clientById.get(a.clientId)?.agreement : ""));
    const last6 = Array.from({ length: 6 }, (_, k) => {
      const [y, m] = month.split("-").map(Number);
      const d = new Date(Date.UTC(y, m - 1 - (5 - k), 1));
      const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      return {
        label: monthLabel(ym),
        value: dental.filter((i) => isPaid(i) && inMonth(i.paidDate, ym))
          .reduce((s, i) => s + num(i.totalValue), 0),
      };
    });
    return { ativos, assinantes: assinantes.length, recebidoMes, totalAberto, totalVencido, tratamentos, last6 };
  }, [data, month]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  if (!calc) return null;
  const recebido = calc.recebidoMes.reduce((s, i) => s + num(i.totalValue), 0);
  const inadimplencia = calc.totalAberto > 0 ? (calc.totalVencido / calc.totalAberto) * 100 : 0;

  return (
    <div>
      <div className="w-44 mb-4"><MonthFilter value={month} onChange={setMonth} /></div>
      <Kpis items={[
        { label: "Assinantes ativos", value: String(calc.ativos), sub: `${calc.assinantes} cadastrado(s) no total` },
        { label: `Recebido em ${monthLabel(month)}`, value: brl(recebido), sub: `${calc.recebidoMes.length} baixa(s)` },
        { label: "Inadimplência (vencido/aberto)", value: `${inadimplencia.toFixed(1).replace(".", ",")}%`, sub: `${brl(calc.totalVencido)} vencido de ${brl(calc.totalAberto)} aberto`, danger: inadimplencia > 0 },
        { label: "Ticket médio do mês", value: calc.recebidoMes.length ? brl(recebido / calc.recebidoMes.length) : "—" },
        { label: `Tratamentos atendidos em ${monthLabel(month)}`, value: String(calc.tratamentos.length), sub: "clientes Dentalvidas na Agenda" },
        { label: "A receber (aberto)", value: brl(calc.totalAberto) },
      ]} />
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 mb-1">Recebido Dentalvidas — últimos 6 meses</h3>
        <p className="text-xs text-slate-500 mb-4">Parcelas Dentalvidas baixadas, pelo mês do pagamento.</p>
        {calc.last6.every((b) => b.value === 0) ? (
          <EmptyNote>Nenhuma baixa Dentalvidas nos últimos 6 meses. Gere as mensalidades e baixe os pagamentos para o gráfico andar.</EmptyNote>
        ) : (
          <Bars items={calc.last6} format={(v) => brl(v)} />
        )}
      </div>
    </div>
  );
}
