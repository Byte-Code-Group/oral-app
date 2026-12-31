"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, BadgeCheck, Ban, Check, Download, ExternalLink, FileText, Pencil, Plus, Printer, RefreshCw, ShieldCheck, Trash2, X } from "lucide-react";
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

const SEFAZ_NOTE = "Registro interno NÃO é nota válida. A nota só vale depois de autorizada pelo provedor fiscal (NFS-e de serviço na prefeitura/Emissor Nacional, NF-e de produto na SEFAZ), com chave e protocolo — use o botão Emitir oficial em cada registro e confira a configuração em Configuração Fiscal.";

const STATUS_FISCAL_LABEL: Record<string, string> = {
  NaoEmitida: "Não emitida",
  Processando: "Processando",
  Autorizada: "Autorizada",
  Rejeitada: "Rejeitada",
  Cancelada: "Cancelada (oficial)",
};

function FiscalPill({ row }: { row: Row }) {
  const st = str(row.statusFiscal) || "NaoEmitida";
  const cls = st === "Autorizada" ? "pill-success"
    : st === "Rejeitada" || st === "Cancelada" ? "pill-danger"
    : st === "Processando" ? "pill-warning" : "pill-neutral";
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span className={`pill ${cls}`}>{STATUS_FISCAL_LABEL[st] ?? st}{str(row.ambiente) === "homologacao" && st !== "NaoEmitida" ? " · homologação" : ""}</span>
      {str(row.chave) && <span className="text-[11px] text-slate-500 break-all">Chave: {str(row.chave)}</span>}
      {str(row.protocolo) && <span className="text-[11px] text-slate-500">Protocolo: {str(row.protocolo)}</span>}
      {str(row.erroFiscal) && <span className="text-[11px] text-red-600">{str(row.erroFiscal)}</span>}
    </span>
  );
}

/** Chama a API fiscal e transforma erro/faltas em mensagem clara na tela. */
async function fiscalCall(path: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const r = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok) throw new Error(str(j.error) || "Falha na comunicação com o provedor fiscal.");
  return j;
}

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
  const [cancellingOfficial, setCancellingOfficial] = useState<Row | null>(null);
  const [busyId, setBusyId] = useState("");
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

  async function emitOfficial(row: Row) {
    setBusyId(row.id);
    const ok = await run(async () => {
      const j = await fiscalCall("/api/fiscal/emitir", {
        method: "POST", body: JSON.stringify({ invoiceId: row.id }),
      });
      toast(str(j.mensagem) || "Nota enviada ao provedor.");
    });
    setBusyId("");
    if (ok) invoices.reload();
  }

  async function consultOfficial(row: Row) {
    setBusyId(row.id);
    const ok = await run(async () => {
      const j = await fiscalCall(`/api/fiscal/consultar?invoiceId=${row.id}`);
      toast(`Status oficial: ${STATUS_FISCAL_LABEL[str(j.statusFiscal)] ?? str(j.statusFiscal)}${str(j.chave) ? ` · chave ${str(j.chave)}` : ""}`);
    });
    setBusyId("");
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
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Novo registro interno</button>
      </div>
      <LoadingOrError loading={invoices.loading} error={invoices.error} reload={invoices.reload} />
      {!invoices.loading && !invoices.error && (
        rows.length === 0
          ? <p className="empty-state">Nenhum registro neste bloco ainda. Crie o registro interno e depois use Emitir oficial para gerar a nota válida.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[980px]">
              <thead><tr><th>Número</th><th>Cliente</th><th>Descrição</th><th>Total</th><th>Imposto</th><th>Vencimento</th><th>Registro</th><th>Nota oficial</th><th>Ações</th></tr></thead>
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
                    <td><FiscalPill row={r} /></td>
                    <td>
                      <span className="flex gap-1 flex-wrap">
                        {str(r.statusFiscal) !== "Autorizada" && str(r.status) !== "Cancelada" && (
                          <button title="Emitir nota oficial no provedor fiscal" className="btn-ghost btn-icon-sm"
                            disabled={busyId === r.id} onClick={() => emitOfficial(r)}>
                            <BadgeCheck size={14} />{busyId === r.id ? "Emitindo..." : "Emitir oficial"}
                          </button>
                        )}
                        {str(r.providerRef) && (
                          <button title="Consultar status no provedor" aria-label={`Consultar nota ${str(r.number)}`} className="btn-icon btn-icon-sm"
                            disabled={busyId === r.id} onClick={() => consultOfficial(r)}>
                            <RefreshCw size={15} />
                          </button>
                        )}
                        {str(r.xmlUrl) && (
                          <a title="Baixar XML oficial" aria-label={`XML oficial da nota ${str(r.number)}`} className="btn-icon btn-icon-sm"
                            href={str(r.xmlUrl)} target="_blank" rel="noreferrer"><Download size={15} /></a>
                        )}
                        {str(r.pdfUrl) && (
                          <a title="Abrir PDF oficial (DANFE/DANFSe)" aria-label={`PDF oficial da nota ${str(r.number)}`} className="btn-icon btn-icon-sm"
                            href={str(r.pdfUrl)} target="_blank" rel="noreferrer"><ExternalLink size={15} /></a>
                        )}
                        <button title="Imprimir folha interna (não é a nota oficial)" aria-label={`Imprimir registro ${str(r.number)}`} className="btn-icon btn-icon-sm" onClick={() => setPrinting(r)}>
                          <Printer size={15} />
                        </button>
                        {!str(r.xmlUrl) && (
                          <button title="Baixar XML interno (controle, sem valor fiscal)" aria-label={`Baixar XML interno ${str(r.number)}`} className="btn-icon btn-icon-sm"
                            onClick={() => downloadFile(`registro-interno-${str(r.number)}.xml`, str(r.xml) || buildXml(r, unitName))}>
                            <Download size={15} />
                          </button>
                        )}
                        {str(r.statusFiscal) === "Autorizada" && (
                          <button title="Cancelar nota oficial no provedor" aria-label={`Cancelar nota oficial ${str(r.number)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setCancellingOfficial(r)}>
                            <Ban size={15} />
                          </button>
                        )}
                        {str(r.status) === "Emitida" && str(r.statusFiscal) !== "Autorizada" && (
                          <button title="Cancelar registro interno" aria-label={`Cancelar registro ${str(r.number)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setCancelling(r)}>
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
        <ConfirmDialog title={`Cancelar o registro interno ${str(cancelling.number)}?`}
          message="O registro fica como Cancelado. Isto NÃO cancela nota oficial já autorizada — para isso use o cancelamento oficial. A cobrança no Financeiro não é apagada automaticamente."
          confirmLabel="Cancelar registro"
          onCancel={() => setCancelling(null)}
          onConfirm={() => cancel(cancelling)} />
      )}
      {cancellingOfficial && (
        <CancelOfficial row={cancellingOfficial}
          onClose={() => setCancellingOfficial(null)}
          onDone={() => { setCancellingOfficial(null); invoices.reload(); }} />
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
    }, installment && dueDate ? "Registro interno criado e cobrança gerada. Para nota válida, use Emitir oficial na lista." : "Registro interno criado. Para nota válida, use Emitir oficial na lista.");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <Drawer title="Novo registro interno" subtitle={`Número sequencial deste bloco: ${nextNumber}. ${SEFAZ_NOTE}`} onClose={onClose} size="wide"
      footer={
        <div className="flex gap-2">
          <button type="submit" form="emitir-nota" disabled={saving} className="btn-primary flex-1">
            <FileText size={16} />{saving ? "Salvando..." : "Salvar registro interno"}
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
    <Drawer title={`Nota ${str(row.number)}`} subtitle="Folha de controle interno — não é a nota oficial" onClose={onClose} size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={() => printSheet(sheetRef.current, `Nota ${str(row.number)}`)} className="btn-primary flex-1"><Printer size={16} />Imprimir folha interna</button>
          <button onClick={() => downloadFile(`nota-${str(row.number)}.xml`, str(row.xml) || buildXml(row, unitName))} className="btn-ghost">
            <Download size={16} />XML
          </button>
          <button onClick={onClose} className="btn-ghost">Fechar</button>
        </div>
      }>
      <div ref={sheetRef} className="print-area bg-white border border-slate-200 rounded-card p-8 sm:p-12">
        <SheetHeader unitName={unitName} right={<>Registro interno nº {str(row.number)}<span className="block">{str(row.status)}</span></>} />
        <h2 className="text-xl font-bold text-slate-900 mt-8">Folha de controle interno da nota</h2>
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
            Registro interno do sistema Oraldents, sem valor fiscal. A nota válida é a autorizada pelo provedor, com chave e protocolo (botões XML/PDF oficiais na lista).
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

/** Cancelamento da nota oficial no provedor (justificativa obrigatória). */
function CancelOfficial({ row, onClose, onDone }: { row: Row; onClose: () => void; onDone: () => void }) {
  const [justificativa, setJustificativa] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      const j = await fiscalCall("/api/fiscal/cancelar", {
        method: "POST", body: JSON.stringify({ invoiceId: row.id, justificativa }),
      });
      toast(str(j.mensagem) || "Nota oficial cancelada.");
    });
    setSaving(false);
    if (ok) onDone();
  }
  return (
    <Drawer title={`Cancelar nota oficial ${str(row.number)}`}
      subtitle={`Chave ${str(row.chave) || "—"}. O cancelamento é pedido ao provedor/prefeitura/SEFAZ e pode ser recusado fora do prazo.`}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="cancelar-oficial" disabled={saving} className="btn-primary flex-1">
            <Ban size={16} />{saving ? "Cancelando..." : "Cancelar nota oficial"}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">Voltar</button>
        </div>
      }>
      <form id="cancelar-oficial" onSubmit={submit} className="space-y-4">
        <Field label="Justificativa" required hint="Mínimo de 15 caracteres; fica registrada no evento de cancelamento.">
          <textarea className="input-box mt-1.5" rows={3} value={justificativa} required minLength={15}
            onChange={(e) => setJustificativa(e.target.value)}
            placeholder="Ex.: Nota emitida com valor incorreto, será reemitida." />
        </Field>
      </form>
    </Drawer>
  );
}

type ChecklistItem = { chave: string; rotulo: string; ok: boolean; detalhe: string };

const REGIMES = [
  { value: "simples_nacional", label: "Simples Nacional (ME/EPP)" },
  { value: "mei", label: "MEI" },
  { value: "simples_excesso", label: "Simples Nacional — excesso de sublimite" },
  { value: "lucro_presumido", label: "Lucro Presumido" },
  { value: "lucro_real", label: "Lucro Real" },
];

/**
 * Configuração Fiscal da unidade: dados da empresa, ambiente, checklist do
 * que falta para a nota ser válida e passo a passo. Token e certificado
 * nunca passam por esta tela.
 */
export function FiscalConfigPanel() {
  const [cfg, setCfg] = useState<Record<string, unknown> | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [tokenPresente, setTokenPresente] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  function apply(j: Record<string, unknown>) {
    const c = (j.config ?? {}) as Record<string, unknown>;
    setCfg(c);
    setChecklist((j.checklist ?? []) as ChecklistItem[]);
    setTokenPresente(j.tokenPresente === true);
    setForm({
      cnpj: maskCpfCnpj(str(c.cnpj)), razaoSocial: str(c.razaoSocial),
      inscricaoMunicipal: str(c.inscricaoMunicipal), inscricaoEstadual: str(c.inscricaoEstadual),
      regime: str(c.regime) || "simples_nacional", municipio: str(c.municipio),
      codigoMunicipioIbge: str(c.codigoMunicipioIbge), uf: str(c.uf),
      codigoServico: str(c.codigoServico) || "04.12.01",
      aliquotaIss: c.aliquotaIss === null || c.aliquotaIss === undefined ? "" : percentText(c.aliquotaIss),
      ambiente: str(c.ambiente) || "homologacao",
      certificadoValidade: str(c.certificadoValidade),
      cfopPadrao: str(c.cfopPadrao) || "5102", ncmPadrao: str(c.ncmPadrao),
      ativo: c.ativo === true ? "sim" : "nao",
    });
  }

  useEffect(() => {
    fiscalCall("/api/fiscal/config").then(apply)
      .catch((e) => toast(e instanceof Error ? e.message : "Falha ao carregar a configuração fiscal.", "err"))
      .finally(() => setLoading(false));
  }, []);

  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const faltam = checklist.filter((i) => !i.ok && i.chave !== "ambiente");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      const j = await fiscalCall("/api/fiscal/config", {
        method: "PUT",
        body: JSON.stringify({
          ...form,
          aliquotaIss: percentValue(form.aliquotaIss ?? ""),
          ativo: form.ativo === "sim",
        }),
      });
      apply(j);
    }, "Configuração fiscal salva.");
    setSaving(false);
    void ok;
  }

  if (loading) return <LoadingOrError loading error={null} reload={() => location.reload()} />;

  return (
    <div>
      <Note>
        Clínica odontológica emite <strong>NFS-e de serviço</strong> (padrão nacional; ME/EPP do Simples pelo
        Emissor Nacional) e <strong>NF-e modelo 55</strong> só para produto. A emissão oficial passa por um
        provedor fiscal via API (<strong>Focus NFe</strong>), que guarda o certificado e fala com
        prefeitura/SEFAZ. {faltam.length
          ? <>Hoje faltam <strong>{faltam.length} item(ns)</strong> para a nota ser válida — veja o checklist.</>
          : <>Checklist completo: dá para emitir {form.ambiente === "producao" ? "em produção (nota válida)" : "em homologação (teste, sem valor fiscal)"}.</>}
      </Note>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <section className="border border-slate-200 rounded-card p-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 mb-3"><ShieldCheck size={16} />Checklist da nota válida</h3>
          <ul className="space-y-2 text-sm">
            {checklist.map((i) => (
              <li key={i.chave} className="flex gap-2">
                {i.ok ? <Check size={16} className="text-emerald-600 shrink-0 mt-0.5" /> : <X size={16} className="text-red-500 shrink-0 mt-0.5" />}
                <span><strong className="text-slate-800">{i.rotulo}</strong>
                  <span className="block text-slate-500">{i.detalhe}</span></span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 mt-3">
            Token do provedor no servidor: <strong>{tokenPresente ? "presente" : "ausente"}</strong> (o valor nunca aparece aqui).
          </p>
        </section>

        <section className="border border-slate-200 rounded-card p-4">
          <h3 className="font-semibold text-slate-800 mb-3">Passo a passo para ligar</h3>
          <ol className="list-decimal ml-5 space-y-2 text-sm text-slate-600">
            <li>Contrate o provedor fiscal (Focus NFe, plano Solo ~R$ 94,90/mês com 100 documentos) no CNPJ da clínica.</li>
            <li>Tenha o <strong>certificado e-CNPJ A1</strong> da clínica e cadastre-o <strong>no painel da Focus</strong> (nunca neste sistema). Informe aqui só a validade.</li>
            <li>Copie o token da Focus direto para a variável <code>FOCUS_NFE_TOKEN</code> no servidor (ambiente de homologação primeiro; o token de produção é outro).</li>
            <li>Preencha os dados ao lado, ative a emissão e teste em <strong>homologação</strong>: crie um registro e use <strong>Emitir oficial</strong>.</li>
            <li>Com o teste autorizado, troque o token do servidor pelo de produção, mude o ambiente para <strong>Produção</strong> e emita a primeira nota válida.</li>
            <li>Confirme com o contador: código de serviço (odontologia 04.12.01), alíquota de ISS do município e, para produto, IE, CFOP e NCM.</li>
          </ol>
          {form.ambiente === "producao" && (
            <p className="flex gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-card p-3 mt-3">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              Ambiente de produção: cada Emitir oficial gera nota com valor fiscal. Confira o token do servidor é o de produção.
            </p>
          )}
        </section>
      </div>

      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="CNPJ da clínica" required>
            <input className="input-box mt-1.5 tabular-nums" value={form.cnpj ?? ""} placeholder="00.000.000/0001-00"
              onChange={(e) => set("cnpj")(maskCpfCnpj(e.target.value))} />
          </Field>
          <Field label="Razão social" required><TextInput value={form.razaoSocial ?? ""} onChange={set("razaoSocial")} required /></Field>
          <Field label="Inscrição municipal" hint="Prestador de serviço na prefeitura (NFS-e).">
            <TextInput value={form.inscricaoMunicipal ?? ""} onChange={set("inscricaoMunicipal")} />
          </Field>
          <Field label="Inscrição estadual" hint="Só para NF-e de produto.">
            <TextInput value={form.inscricaoEstadual ?? ""} onChange={set("inscricaoEstadual")} />
          </Field>
          <Field label="Regime tributário">
            <Pick label="Regime" value={form.regime ?? "simples_nacional"} onChange={set("regime")} options={REGIMES} />
          </Field>
          <Field label="Ambiente" hint="Homologação = teste sem valor fiscal. Produção = nota válida.">
            <Pick label="Ambiente" value={form.ambiente ?? "homologacao"} onChange={set("ambiente")}
              options={[{ value: "homologacao", label: "Homologação (teste)" }, { value: "producao", label: "Produção (nota válida)" }]} />
          </Field>
          <Field label="Município"><TextInput value={form.municipio ?? ""} onChange={set("municipio")} placeholder="Ex.: Arcos" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Código IBGE do município" hint="7 dígitos.">
              <TextInput value={form.codigoMunicipioIbge ?? ""} onChange={(v) => set("codigoMunicipioIbge")(v.replace(/\D/g, "").slice(0, 7))} />
            </Field>
            <Field label="UF"><TextInput value={form.uf ?? ""} onChange={(v) => set("uf")(v.toUpperCase().slice(0, 2))} placeholder="MG" /></Field>
          </div>
          <Field label="Código de tributação do serviço" hint="Padrão nacional; odontologia: 04.12.01.">
            <TextInput value={form.codigoServico ?? ""} onChange={set("codigoServico")} placeholder="04.12.01" />
          </Field>
          <Field label="Alíquota de ISS" hint="Do município; confirme com o contador.">
            <PercentInput value={form.aliquotaIss ?? ""} onChange={set("aliquotaIss")} />
          </Field>
          <Field label="Validade do certificado A1" hint="O certificado fica no painel da Focus; aqui só a data, para alerta.">
            <DateInput wrapClassName="mt-1.5" value={form.certificadoValidade ?? ""} onChange={set("certificadoValidade")} label="Validade do certificado" />
          </Field>
          <Field label="Emissão oficial">
            <Pick label="Emissão oficial" value={form.ativo ?? "nao"} onChange={set("ativo")}
              options={[{ value: "nao", label: "Desativada" }, { value: "sim", label: "Ativada" }]} />
          </Field>
          <Field label="CFOP padrão (produto)"><TextInput value={form.cfopPadrao ?? ""} onChange={set("cfopPadrao")} placeholder="5102" /></Field>
          <Field label="NCM padrão (produto)" hint="8 dígitos; sem ele a NF-e de produto não emite.">
            <TextInput value={form.ncmPadrao ?? ""} onChange={(v) => set("ncmPadrao")(v.replace(/\D/g, "").slice(0, 8))} />
          </Field>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Check size={16} />{saving ? "Salvando..." : "Salvar configuração fiscal"}
        </button>
        {cfg && Object.keys(cfg).length === 0 && (
          <p className="text-sm text-slate-500">Nenhuma configuração salva ainda para esta unidade.</p>
        )}
      </form>
    </div>
  );
}
