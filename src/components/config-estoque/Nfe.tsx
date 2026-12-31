"use client";
import { useEffect, useRef, useState } from "react";
import { Ban, Check, Download, FileText, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import DateInput from "@/components/DateInput";
import { printSheet } from "@/lib/print";
import { brl, fmtDate } from "@/lib/utils";
import { maskCpfCnpj } from "@/lib/masks";
import { toast } from "@/lib/toast";
import { apiDelete, apiSave, currentUnit, downloadFile, escXml, fetchAll, num, run, str, type Row } from "./api";
import {
  Field, LoadingOrError, MoneyInput, Note, PercentInput, Pick, SheetHeader, StatusPill, TextInput,
  moneyText, moneyValue, percentText, percentValue, rowOptions, useRows,
} from "./ui";
import { defaultTaxRate } from "./Procedimentos";

const SEFAZ_NOTE = "Emissão interna completa (número, imposto, XML e DANFE simplificado). A transmissão para a SEFAZ exige certificado digital da clínica — sem ele, a nota vale como controle interno e para cobrança, não como documento fiscal autorizado.";

/** Monta o XML da nota (estrutura simplificada, gravada na nota e baixável). */
function buildXml(row: Row, unitName: string): string {
  const total = num(row.total);
  const tax = num(row.taxAmount);
  return `<?xml version="1.0" encoding="UTF-8"?>
<NFeInterna>
  <infNFe>
    <ide>
      <numero>${escXml(str(row.number))}</numero>
      <emissao>${escXml(str(row.createdAt) || new Date().toISOString())}</emissao>
      <status>${escXml(str(row.status))}</status>
    </ide>
    <emit><nome>${escXml(unitName || "Oraldents")}</nome></emit>
    <dest>
      <nome>${escXml(str(row.clientName))}</nome>
      <documento>${escXml(str(row.clientDocument))}</documento>
    </dest>
    <det>
      <descricao>${escXml(str(row.description))}</descricao>
      <valor>${total.toFixed(2)}</valor>
    </det>
    <imposto>
      <aliquota>${num(row.taxRate).toFixed(2)}</aliquota>
      <valor>${tax.toFixed(2)}</valor>
    </imposto>
    <total><valorTotal>${total.toFixed(2)}</valorTotal><valorLiquido>${(total - tax).toFixed(2)}</valorLiquido></total>
    ${row.installment ? `<cobranca><parcela>${escXml(str(row.installment))}</parcela><vencimento>${escXml(str(row.dueDate).slice(0, 10))}</vencimento></cobranca>` : ""}
  </infNFe>
</NFeInterna>`;
}

/**
 * Bloco de NF-e (matriz, produto, avulsa): emitir com número sequencial,
 * cliente com documento, descrição, alíquota padrão das Configurações,
 * imposto calculado, XML gerado/baixável, DANFE simplificado, cancelamento
 * e parcela que vira cobrança no Financeiro.
 */
export function Invoices({ scope }: { scope: string }) {
  const invoices = useRows("invoices", { scope });
  const [creating, setCreating] = useState(false);
  const [printing, setPrinting] = useState<Row | null>(null);
  const [cancelling, setCancelling] = useState<Row | null>(null);
  const [unitName, setUnitName] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => { currentUnit().then((u) => setUnitName(u.name)); }, []);
  const rows = invoices.rows
    .filter((r) => !q || `${str(r.number)} ${str(r.clientName)}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => str(b.createdAt).localeCompare(str(a.createdAt)));
  const emitted = rows.filter((r) => str(r.status) === "Emitida");
  const totalEmitted = emitted.reduce((s, r) => s + num(r.total), 0);

  async function cancel(row: Row) {
    const ok = await run(async () => {
      const cancelled = { ...row, status: "Cancelada" };
      await apiSave("invoices", { status: "Cancelada", xml: buildXml(cancelled, unitName), sourceBlock: scope }, row.id);
    }, `Nota ${str(row.number)} cancelada.`);
    setCancelling(null);
    if (ok) invoices.reload();
  }

  return (
    <div>
      <Note>{SEFAZ_NOTE}</Note>
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">
        <span className="flex items-center gap-3 flex-wrap">
          <input className="input-box max-w-sm" placeholder="Buscar por número ou cliente..." value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="text-sm text-slate-500">{emitted.length} emitida{emitted.length === 1 ? "" : "s"} · {brl(totalEmitted)}</span>
        </span>
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Emitir nota</button>
      </div>
      <LoadingOrError loading={invoices.loading} error={invoices.error} reload={invoices.reload} />
      {!invoices.loading && !invoices.error && (
        rows.length === 0
          ? <p className="empty-state">Nenhuma nota emitida neste bloco ainda.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[820px]">
              <thead><tr><th>Número</th><th>Cliente</th><th>Descrição</th><th>Total</th><th>Imposto</th><th>Vencimento</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{str(r.number)}</td>
                    <td>{str(r.clientName)}</td>
                    <td>{str(r.description) || "—"}</td>
                    <td>{brl(num(r.total))}</td>
                    <td>{num(r.taxAmount) > 0 ? `${brl(num(r.taxAmount))} (${percentText(r.taxRate)}%)` : "—"}</td>
                    <td>{r.dueDate ? fmtDate(str(r.dueDate)) : "—"}</td>
                    <td><StatusPill status={str(r.status)} /></td>
                    <td>
                      <span className="flex gap-1">
                        <button title="Imprimir DANFE simplificado" aria-label={`Imprimir nota ${str(r.number)}`} className="btn-icon btn-icon-sm" onClick={() => setPrinting(r)}>
                          <Printer size={15} />
                        </button>
                        <button title="Baixar XML" aria-label={`Baixar XML da nota ${str(r.number)}`} className="btn-icon btn-icon-sm"
                          onClick={() => downloadFile(`nota-${str(r.number)}.xml`, str(r.xml) || buildXml(r, unitName))}>
                          <Download size={15} />
                        </button>
                        {str(r.status) === "Emitida" && (
                          <button title="Cancelar nota" aria-label={`Cancelar nota ${str(r.number)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setCancelling(r)}>
                            <Ban size={15} />
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {creating && (
        <IssueInvoice scope={scope} unitName={unitName} existing={invoices.rows}
          onClose={() => setCreating(false)} onDone={() => { setCreating(false); invoices.reload(); }} />
      )}
      {printing && <Danfe row={printing} unitName={unitName} onClose={() => setPrinting(null)} />}
      {cancelling && (
        <ConfirmDialog title={`Cancelar a nota ${str(cancelling.number)}?`}
          message="A nota fica registrada como Cancelada (com XML atualizado). A cobrança gerada no Financeiro não é apagada automaticamente."
          confirmLabel="Cancelar nota"
          onCancel={() => setCancelling(null)}
          onConfirm={() => cancel(cancelling)} />
      )}
    </div>
  );
}

function IssueInvoice({ scope, unitName, existing, onClose, onDone }: {
  scope: string; unitName: string; existing: Row[]; onClose: () => void; onDone: () => void;
}) {
  const [clients, setClients] = useState<Row[]>([]);
  const [plans, setPlans] = useState<Row[]>([]);
  const [clientName, setClientName] = useState("");
  const [clientDocument, setClientDocument] = useState("");
  const [description, setDescription] = useState("");
  const [totalText, setTotalText] = useState("");
  const [rateText, setRateText] = useState("");
  const [installment, setInstallment] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  const nextNumber = useMemoNumber(existing);

  useEffect(() => {
    Promise.all([fetchAll("clients"), fetchAll("priceTables", { scope: "planos-nf-disponiveis" }), defaultTaxRate()])
      .then(([c, p, rate]) => {
        setClients(c);
        setPlans(p);
        setRateText(percentText(rate));
      })
      .catch(() => toast("Não foi possível carregar clientes e planos.", "err"));
  }, []);

  const total = moneyValue(totalText) ?? 0;
  const rate = percentValue(rateText) ?? 0;
  const tax = Math.round(total * rate) / 100;

  function pickClient(name: string) {
    setClientName(name);
    const client = clients.find((c) => str(c.name) === name);
    if (client) setClientDocument(maskCpfCnpj(str(client.cpfCnpj) || str(client.document)));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!clientName.trim()) { toast("Selecione o cliente.", "err"); return; }
    if (total <= 0) { toast("Informe o valor total da nota.", "err"); return; }
    setSaving(true);
    const ok = await run(async () => {
      // Número sequencial conferido na hora de gravar (não só na abertura).
      const current = await fetchAll("invoices", { scope });
      const number = nextSequential(current);
      const draft: Row = {
        id: "", number, clientName: clientName.trim(), clientDocument,
        description: description.trim(), total, taxRate: rate, taxAmount: tax,
        status: "Emitida", installment: installment || null, dueDate: dueDate || null,
        createdAt: new Date().toISOString(),
      };
      await apiSave("invoices", {
        number, clientName: clientName.trim(), clientDocument: clientDocument || null,
        description: description.trim() || null, total, taxRate: rate, taxAmount: tax,
        status: "Emitida", installment: installment || null, dueDate: dueDate || null,
        xml: buildXml(draft, unitName), sourceBlock: scope,
      });
      if (installment && dueDate) {
        await apiSave("installments", {
          description: `NF ${number} · ${description.trim() || "Nota fiscal"} (${installment})`,
          totalValue: total, remainingValue: total, dueDate,
          status: "Pendente", clientName: clientName.trim(), kind: "Receber",
          sourceBlock: "cobrancas",
        });
      }
    }, installment && dueDate ? "Nota emitida e cobrança gerada no Financeiro (Boletos)." : "Nota emitida.");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <Drawer title="Emitir nota" subtitle={`Número sequencial deste bloco: ${nextNumber}. ${SEFAZ_NOTE}`} onClose={onClose} size="wide"
      footer={
        <div className="flex gap-2">
          <button type="submit" form="emitir-nota" disabled={saving} className="btn-primary flex-1">
            <FileText size={16} />{saving ? "Emitindo..." : "Emitir nota"}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="emitir-nota" onSubmit={save} className="space-y-4">
        <Field label="Cliente" required>
          <Pick label="Cliente" value={clientName} onChange={pickClient} required allowCustom
            options={rowOptions(clients, "name", "phone")} placeholder="Buscar cliente..." />
        </Field>
        <Field label="CPF / CNPJ do cliente">
          <input className="input-box mt-1.5 tabular-nums" value={clientDocument} placeholder="000.000.000-00"
            onChange={(e) => setClientDocument(maskCpfCnpj(e.target.value))} />
        </Field>
        {plans.length > 0 && (
          <Field label="Aplicar plano NF disponível" hint="Preenche descrição e valor com o plano escolhido.">
            <Pick label="Plano NF" value="" onChange={(v) => {
              const plan = plans.find((p) => p.id === v);
              if (plan) { setDescription(str(plan.procedureName) || str(plan.name)); setTotalText(moneyText(plan.price)); }
            }} options={plans.map((p) => ({ value: p.id, label: str(p.name), sub: brl(num(p.price)) }))}
              placeholder="Escolher plano (opcional)..." />
          </Field>
        )}
        <Field label="Descrição do serviço/produto" required>
          <textarea className="input-box mt-1.5" rows={3} value={description} required
            onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Tratamento ortodôntico — mensalidade" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor total" required><MoneyInput value={totalText} onChange={setTotalText} required /></Field>
          <Field label="Alíquota de imposto" hint="Padrão vindo de Configurações > Alíquota Impostos Retenção NF.">
            <PercentInput value={rateText} onChange={setRateText} />
          </Field>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-card p-4 text-sm space-y-1">
          <p className="flex justify-between"><span>Total da nota</span><strong>{brl(total)}</strong></p>
          <p className="flex justify-between"><span>Imposto retido ({percentText(rate)}%)</span><span>{brl(tax)}</span></p>
          <p className="flex justify-between border-t border-slate-200 pt-1"><span>Valor líquido</span><strong>{brl(total - tax)}</strong></p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Parcela (gera cobrança)" hint="Ex.: 1/3. Com vencimento, vira boleto/cobrança no Financeiro.">
            <TextInput value={installment} onChange={setInstallment} placeholder="1/1" />
          </Field>
          <Field label="Vencimento">
            <DateInput wrapClassName="mt-1.5" value={dueDate} onChange={setDueDate} label="Vencimento" />
          </Field>
        </div>
      </form>
    </Drawer>
  );
}

function nextSequential(rows: Row[]): string {
  const max = rows.reduce((m, r) => Math.max(m, Number(str(r.number).replace(/\D/g, "")) || 0), 0);
  return String(max + 1).padStart(6, "0");
}
function useMemoNumber(rows: Row[]): string {
  return nextSequential(rows);
}

/** DANFE simplificado: folha com emitente, destinatário, itens e totais. */
function Danfe({ row, unitName, onClose }: { row: Row; unitName: string; onClose: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const total = num(row.total);
  const tax = num(row.taxAmount);
  return (
    <Drawer title={`Nota ${str(row.number)}`} subtitle="DANFE simplificado (emissão interna)" onClose={onClose} size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={() => printSheet(sheetRef.current, `Nota ${str(row.number)}`)} className="btn-primary flex-1"><Printer size={16} />Imprimir DANFE</button>
          <button onClick={() => downloadFile(`nota-${str(row.number)}.xml`, str(row.xml) || buildXml(row, unitName))} className="btn-ghost">
            <Download size={16} />XML
          </button>
          <button onClick={onClose} className="btn-ghost">Fechar</button>
        </div>
      }>
      <div ref={sheetRef} className="print-area bg-white border border-slate-200 rounded-card p-8 sm:p-12">
        <SheetHeader unitName={unitName} right={<>NF-e interna nº {str(row.number)}<span className="block">{str(row.status)}</span></>} />
        <h2 className="text-xl font-bold text-slate-900 mt-8">Documento Auxiliar da Nota Fiscal (simplificado)</h2>
        <p className="text-sm text-slate-500 mt-1">
          Emitida em {row.createdAt ? new Date(str(row.createdAt)).toLocaleString("pt-BR") : "—"} · {unitName || "Oraldents"}
        </p>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="border border-slate-200 rounded-card p-4">
            <p className="text-xs uppercase tracking-wide text-slate-400">Destinatário</p>
            <p className="font-semibold text-slate-800 mt-1">{str(row.clientName)}</p>
            {str(row.clientDocument) && <p className="text-slate-600">CPF/CNPJ: {str(row.clientDocument)}</p>}
          </div>
          <div className="border border-slate-200 rounded-card p-4">
            <p className="text-xs uppercase tracking-wide text-slate-400">Cobrança</p>
            <p className="text-slate-800 mt-1">
              {str(row.installment) ? `Parcela ${str(row.installment)}` : "À vista"}
              {row.dueDate ? ` · vence ${fmtDate(str(row.dueDate))}` : ""}
            </p>
            <p className="text-slate-600">Status: {str(row.status)}</p>
          </div>
        </div>
        <table className="w-full mt-6 text-sm">
          <thead>
            <tr><th>Descrição</th><th className="text-right">Valor</th></tr>
          </thead>
          <tbody>
            <tr><td>{str(row.description) || "Serviço/produto"}</td><td className="text-right">{brl(total)}</td></tr>
          </tbody>
          <tfoot>
            <tr><td>Imposto retido ({percentText(row.taxRate)}%)</td><td className="text-right">{brl(tax)}</td></tr>
            <tr><td className="font-bold">Valor líquido</td><td className="text-right font-bold">{brl(total - tax)}</td></tr>
            <tr><td className="font-bold">Total da nota</td><td className="text-right font-bold">{brl(total)}</td></tr>
          </tfoot>
        </table>
        <footer className="mt-12">
          <p className="print-meta text-xs text-slate-400">
            Emissão interna do sistema Oraldents. Transmissão à SEFAZ requer certificado digital da clínica.
          </p>
        </footer>
      </div>
    </Drawer>
  );
}

/** Planos NF Disponíveis: planos com valor, aplicáveis na emissão. */
export function NfPlans() {
  return (
    <div>
      <Note>
        Planos/valores prontos para nota. Ao emitir, o campo <strong>Aplicar plano NF disponível</strong>{" "}
        preenche descrição e valor com o plano escolhido.
      </Note>
      <CrudPlans />
    </div>
  );
}

function CrudPlans() {
  const plans = useRows("priceTables", { scope: "planos-nf-disponiveis" });
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  return (
    <div>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Plus size={16} />Novo plano</button>
      </div>
      <LoadingOrError loading={plans.loading} error={plans.error} reload={plans.reload} />
      {!plans.loading && !plans.error && (
        plans.rows.length === 0
          ? <p className="empty-state">Nenhum plano NF cadastrado.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[520px]">
              <thead><tr><th>Plano</th><th>Descrição na nota</th><th>Valor</th><th>Ações</th></tr></thead>
              <tbody>
                {plans.rows.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{str(p.name)}</td>
                    <td>{str(p.procedureName)}</td>
                    <td>{brl(num(p.price))}</td>
                    <td>
                      <span className="flex gap-1">
                        <button title="Editar plano" aria-label={`Editar ${str(p.name)}`} className="btn-icon btn-icon-sm" onClick={() => setForm(p)}><Pencil size={15} /></button>
                        <button title="Excluir plano" aria-label={`Excluir ${str(p.name)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(p)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {form && <PlanForm row={form} onClose={() => setForm(null)} onDone={() => { setForm(null); plans.reload(); }} />}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este plano?" message={`"${str(confirmDelete.name)}" será removido.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("priceTables", confirmDelete.id), "Plano excluído.");
            setConfirmDelete(null);
            if (ok) plans.reload();
          }} />
      )}
    </div>
  );
}

function PlanForm({ row, onClose, onDone }: { row: Row; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(str(row.name));
  const [description, setDescription] = useState(str(row.procedureName));
  const [price, setPrice] = useState(moneyText(row.price));
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("priceTables", {
        name: name.trim(), procedureName: description.trim() || name.trim(),
        price: moneyValue(price) ?? 0, sourceBlock: "planos-nf-disponiveis",
      }, row.id || undefined);
    }, row.id ? "Plano atualizado." : "Plano criado.");
    setSaving(false);
    if (ok) onDone();
  }
  return (
    <Drawer title={row.id ? "Editar plano NF" : "Novo plano NF"} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="plano-nf-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar plano"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="plano-nf-form" onSubmit={save} className="space-y-4">
        <Field label="Nome do plano" required><TextInput value={name} onChange={setName} placeholder="Ex.: Mensalidade orto" required /></Field>
        <Field label="Descrição que vai na nota"><TextInput value={description} onChange={setDescription} /></Field>
        <Field label="Valor" required><MoneyInput value={price} onChange={setPrice} required /></Field>
      </form>
    </Drawer>
  );
}
