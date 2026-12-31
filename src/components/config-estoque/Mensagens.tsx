"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, MessageCircle, Plus, Send, ShieldCheck, Trash2, X } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import CrudTable from "@/components/CrudTable";
import { toast } from "@/lib/toast";
import { brl } from "@/lib/utils";
import { apiDelete, apiSave, currentUnit, fetchAll, fillVars, run, str, waLink, type Row } from "./api";
import { Field, LoadingOrError, Note, Pick, StatusPill, TextInput, rowOptions, useRows } from "./ui";

const VARS_HINT = "Variáveis: {nome} {data} {hora} {unidade} — trocadas pelos dados reais no disparo.";

/**
 * Modelos de Mensagem e Contextos: texto com variáveis, prévia preenchida e
 * uso direto no disparo (gera o registro em Disparos e abre o WhatsApp).
 * Contexto = situação de uso (confirmação, aniversário, cobrança...).
 */
export function MessageModels({ kind }: { kind: "modelos-de-mensagem" | "contextos" }) {
  const [using, setUsing] = useState<Row | null>(null);
  const isContext = kind === "contextos";
  return (
    <div>
      <Note>
        {isContext
          ? "Contextos de conversa: a situação (confirmação, retorno, cobrança) com o texto padrão dela."
          : "Textos prontos para WhatsApp/SMS."}{" "}
        {VARS_HINT} O botão <strong>Usar</strong> preenche com um cliente e dispara.
      </Note>
      <CrudTable
        model="messageTemplates"
        scopeFilter={kind}
        createLabel={isContext ? "Novo contexto" : "Novo modelo"}
        columns={[{ key: "name", label: "Nome" }, { key: "context", label: "Contexto" }, { key: "content", label: "Texto" }]}
        fields={[
          { key: "name", label: "Nome" },
          { key: "context", label: "Contexto / situação", options: ["Confirmação de consulta", "Lembrete", "Retorno", "Aniversário", "Cobrança", "Pós-atendimento", "Captação", "Outro"], allowCustom: true },
          { key: "content", label: "Texto da mensagem", type: "textarea" },
        ]}
        extraAction={(row) => (
          <button title="Usar modelo" aria-label={`Usar ${str(row.name)}`} className="btn-icon btn-icon-sm"
            onClick={() => setUsing(row as Row)}>
            <Send size={15} />
          </button>
        )}
      />
      {using && <UseTemplate tpl={using} onClose={() => setUsing(null)} />}
    </div>
  );
}

function UseTemplate({ tpl, onClose }: { tpl: Row; onClose: () => void }) {
  const [people, setPeople] = useState<Row[]>([]);
  const [personKey, setPersonKey] = useState("");
  const [unitName, setUnitName] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    Promise.all([fetchAll("clients"), fetchAll("leads"), currentUnit()])
      .then(([c, l, u]) => { setPeople([...c, ...l]); setUnitName(u.name); })
      .catch(() => toast("Não foi possível carregar clientes e leads.", "err"));
  }, []);
  const person = people.find((p) => `${str(p.name)}|${str(p.phone)}` === personKey);
  const message = fillVars(str(tpl.content), { nome: person ? str(person.name).split(" ")[0] : undefined, unidade: unitName });

  async function dispatch(openWhats: boolean) {
    if (!person) { toast("Selecione quem vai receber.", "err"); return; }
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("messageDispatches", {
        channel: "WhatsApp", recipientName: str(person.name), phone: str(person.phone) || null,
        message, status: openWhats && str(person.phone) ? "Enviado" : "Pendente",
      });
    }, "Disparo registrado.");
    setSaving(false);
    if (ok) {
      if (openWhats && str(person.phone)) window.open(waLink(str(person.phone), message), "_blank");
      onClose();
    }
  }

  return (
    <Drawer title={`Usar — ${str(tpl.name)}`} subtitle={VARS_HINT} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button onClick={() => dispatch(true)} disabled={saving} className="btn-primary flex-1">
            <MessageCircle size={16} />{saving ? "Registrando..." : "Enviar pelo WhatsApp"}
          </button>
          <button onClick={() => dispatch(false)} disabled={saving} className="btn-ghost">Só registrar</button>
        </div>
      }>
      <div className="space-y-4">
        <Field label="Quem recebe" required hint="Clientes e leads da unidade.">
          <Pick label="Quem recebe" value={personKey} onChange={setPersonKey} required
            options={people.map((p) => ({ value: `${str(p.name)}|${str(p.phone)}`, label: str(p.name), sub: str(p.phone) || "sem telefone" }))}
            placeholder="Buscar cliente ou lead..." />
        </Field>
        <div>
          <p className="field-label">Prévia preenchida</p>
          <div className="mt-1.5 bg-emerald-50 border border-emerald-100 rounded-card p-4 text-sm leading-6 text-slate-800 whitespace-pre-wrap">
            {message}
          </div>
          {person && !str(person.phone) && <p className="text-xs text-red-600 mt-2">Esta pessoa não tem telefone cadastrado — dá para registrar, mas não abrir o WhatsApp.</p>}
        </div>
      </div>
    </Drawer>
  );
}

type Audience = "clientes" | "leads" | "todos";
const AUDIENCE_LABEL: Record<Audience, string> = { clientes: "Clientes", leads: "Leads", todos: "Clientes e leads" };

/**
 * Campanha de mensagens (bloco Campanha S M S): monta o público, gera um
 * disparo por pessoa com telefone e acompanha o envio. Sem provedor de SMS
 * contratado, o envio é pelo WhatsApp (link por destinatário) com registro
 * interno de quem já foi enviado — a tela diz isso, sem fingir automação.
 */
export function SmsCampaigns() {
  const campaigns = useRows("smsCampaigns");
  const [wa, setWa] = useState<WaState | null>(null);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  const rows = campaigns.rows.filter((r) => str(r.name).toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <Note>
        Crie a campanha, escolha o público e gere os disparos. Com o <strong>WhatsApp oficial</strong> (Cloud API da Meta)
        configurado abaixo, o envio é automático por template aprovado, com status de entregue/lido.
        Sem ele, o fallback é o link wa.me, um destinatário por vez. Não há provedor de SMS contratado.
      </Note>
      <WhatsAppConfigPanel onState={setWa} />
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">
        <input className="input-box max-w-sm" placeholder="Buscar campanha..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Nova campanha</button>
      </div>
      <LoadingOrError loading={campaigns.loading} error={campaigns.error} reload={campaigns.reload} />
      {!campaigns.loading && !campaigns.error && (
        rows.length === 0
          ? <p className="empty-state">Nenhuma campanha ainda. Crie a primeira para gerar disparos.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[640px]">
              <thead><tr><th>Campanha</th><th>Público</th><th>Status</th><th>Gerada em</th><th>Ações</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{str(r.name)}</td>
                    <td>{AUDIENCE_LABEL[str(r.audience) as Audience] ?? (str(r.audience) || "—")}</td>
                    <td><StatusPill status={str(r.status)} /></td>
                    <td>{r.sentAt ? new Date(str(r.sentAt)).toLocaleDateString("pt-BR") : "—"}</td>
                    <td>
                      <span className="flex gap-1">
                        <button className="btn-ghost btn-icon-sm" onClick={() => setOpenId(openId === r.id ? null : r.id)}>
                          <Send size={14} />Disparos
                        </button>
                        <button title="Excluir campanha" aria-label={`Excluir ${str(r.name)}`} className="btn-icon btn-icon-danger btn-icon-sm"
                          onClick={() => setConfirmDelete(r)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {openId && <DispatchList campaignId={openId} wa={wa} />}
      {creating && (
        <NewCampaign wa={wa} onClose={() => setCreating(false)}
          onDone={(id) => { setCreating(false); campaigns.reload(); setOpenId(id); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir esta campanha?"
          message={`A campanha "${str(confirmDelete.name)}" será removida. Os disparos já registrados continuam no histórico.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("smsCampaigns", confirmDelete.id), "Campanha excluída.");
            setConfirmDelete(null);
            if (ok) campaigns.reload();
          }} />
      )}
    </div>
  );
}

function NewCampaign({ wa, onClose, onDone }: { wa: WaState | null; onClose: () => void; onDone: (id: string) => void }) {
  const [name, setName] = useState("");
  const [audience, setAudience] = useState<Audience>("clientes");
  const [message, setMessage] = useState("");
  const [templates, setTemplates] = useState<Row[]>([]);
  const [counts, setCounts] = useState<{ clientes: number; leads: number } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([fetchAll("messageTemplates"), fetchAll("clients"), fetchAll("leads")])
      .then(([t, c, l]) => {
        setTemplates(t);
        setCounts({
          clientes: c.filter((x) => str(x.phone)).length,
          leads: l.filter((x) => str(x.phone)).length,
        });
      })
      .catch(() => toast("Não foi possível carregar modelos e público.", "err"));
  }, []);

  const total = counts ? (audience === "todos" ? counts.clientes + counts.leads : counts[audience]) : null;
  const preview = useMemo(() => fillVars(message, { nome: "Maria" }), [message]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) { toast("Escreva a mensagem ou escolha um modelo.", "err"); return; }
    setSaving(true);
    let campaignId = "";
    const ok = await run(async () => {
      const unit = await currentUnit();
      const [clients, leads] = await Promise.all([
        audience !== "leads" ? fetchAll("clients") : Promise.resolve([] as Row[]),
        audience !== "clientes" ? fetchAll("leads") : Promise.resolve([] as Row[]),
      ]);
      const people = [...clients, ...leads].filter((p) => str(p.phone));
      const campaign = await apiSave("smsCampaigns", {
        name: name.trim(), message: message.trim(), audience,
        status: people.length ? "Ativa" : "Pausada",
        sentAt: new Date().toISOString(), unitId: unit.id || null,
      });
      campaignId = campaign.id;
      for (const p of people) {
        await apiSave("messageDispatches", {
          campaignId, channel: "WhatsApp", recipientName: str(p.name), phone: str(p.phone),
          message: fillVars(message.trim(), { nome: str(p.name).split(" ")[0], unidade: unit.name }),
          status: "Pendente",
        });
      }
      if (!people.length) toast("Campanha criada, mas ninguém do público tem telefone cadastrado.", "err");
    }, "Campanha criada e disparos gerados.");
    setSaving(false);
    if (ok) onDone(campaignId);
  }

  return (
    <Drawer title="Nova campanha" subtitle="Gera um disparo por pessoa com telefone, para enviar pelo WhatsApp." onClose={onClose} size="wide"
      footer={
        <div className="flex gap-2">
          <button type="submit" form="nova-campanha" disabled={saving} className="btn-primary flex-1">
            <Send size={16} />{saving ? "Gerando disparos..." : `Gerar disparos${total !== null ? ` (${total})` : ""}`}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="nova-campanha" onSubmit={save} className="space-y-4">
        <Field label="Nome da campanha" required>
          <TextInput value={name} onChange={setName} placeholder="Ex.: Retorno de limpeza — janeiro" required />
        </Field>
        <Field label="Público" required hint={counts ? `Com telefone: ${counts.clientes} clientes e ${counts.leads} leads nesta unidade.` : "Contando o público..."}>
          <Pick label="Público" value={audience} onChange={(v) => setAudience(v as Audience)} required
            options={(Object.keys(AUDIENCE_LABEL) as Audience[]).map((a) => ({ value: a, label: AUDIENCE_LABEL[a] }))} />
        </Field>
        <Field label="Usar modelo pronto">
          <Pick label="Modelo" value="" onChange={(v) => { const t = templates.find((x) => x.id === v); if (t) setMessage(str(t.content)); }}
            options={rowOptions(templates, "id", "context")} placeholder="Escolher modelo (opcional)..." />
        </Field>
        <Field label="Mensagem" required hint={VARS_HINT}>
          <textarea className="input-box mt-1.5" rows={4} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder="Olá {nome}, ..." required />
        </Field>
        {total !== null && total > 0 && (
          <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-card p-3">
            Custo estimado no WhatsApp oficial: <strong>{brl(total * custoMensagem(wa?.categoria))}</strong>{" "}
            ({total} mensagens de {wa?.categoria === "utilidade" ? "utilidade" : "marketing"} a{" "}
            {brlUnitario(custoMensagem(wa?.categoria))} por mensagem entregue).
            {wa && !wa.configurado && " Ainda não configurado — sem isso, o envio é manual pelo link wa.me, sem custo da Meta."}
          </p>
        )}
        {message.trim() && (
          <div>
            <p className="field-label">Prévia</p>
            <div className="mt-1.5 bg-emerald-50 border border-emerald-100 rounded-card p-4 text-sm leading-6 whitespace-pre-wrap">{preview}</div>
          </div>
        )}
      </form>
    </Drawer>
  );
}

/** Disparos de uma campanha: envio oficial por template ou link wa.me manual. */
function DispatchList({ campaignId, wa }: { campaignId: string; wa: WaState | null }) {
  const dispatches = useRows("messageDispatches", { campaignId });
  const [filter, setFilter] = useState("");
  const rows = dispatches.rows.filter((r) => !filter || str(r.status) === filter);
  const sent = dispatches.rows.filter((r) => ["Enviado", "Entregue", "Lido"].includes(str(r.status))).length;
  const pending = dispatches.rows.filter((r) => !["Enviado", "Entregue", "Lido"].includes(str(r.status))).length;
  const [sendingOfficial, setSendingOfficial] = useState(false);

  async function sendOfficial() {
    setSendingOfficial(true);
    const ok = await run(async () => {
      const r = await fetch("/api/whatsapp/enviar", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(str(j.error) || "Falha no envio oficial.");
      toast(str(j.mensagem) || "Envio oficial concluído.");
      if (Array.isArray(j.detalhesErro) && j.detalhesErro.length) {
        toast(j.detalhesErro.join(" · "), "err");
      }
    });
    setSendingOfficial(false);
    if (ok) dispatches.reload();
  }

  async function mark(row: Row, status: string) {
    const ok = await run(async () => { await apiSave("messageDispatches", { status }, row.id); },
      status === "Enviado" ? "Marcado como enviado." : "Status atualizado.");
    if (ok) dispatches.reload();
  }

  return (
    <div className="mt-5 border-t border-slate-100 pt-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <h3 className="font-semibold text-slate-800">
          Disparos — {sent} de {dispatches.rows.length} enviados
          {pending > 0 && (
            <span className="block text-sm font-normal text-slate-500">
              {pending} pendente(s) · custo estimado do restante: {brl(pending * custoMensagem(wa?.categoria))}
              {" "}({wa?.categoria === "utilidade" ? "utilidade" : "marketing"}, {brlUnitario(custoMensagem(wa?.categoria))}/mensagem entregue)
            </span>
          )}
        </h3>
        {wa?.configurado && pending > 0 ? (
          <button className="btn-primary" disabled={sendingOfficial} onClick={sendOfficial}>
            <Send size={15} />{sendingOfficial ? "Enviando..." : `Enviar pelo WhatsApp oficial (${pending})`}
          </button>
        ) : pending > 0 ? (
          <span className="text-sm text-slate-500">WhatsApp oficial não configurado — envie pelo link de cada destinatário ou configure acima.</span>
        ) : null}
        <span className="w-52">
          <Pick label="Filtrar status" value={filter} onChange={setFilter} placeholder="Todos os status"
            options={["Pendente", "Enviado", "Entregue", "Lido", "Erro"].map((s) => ({ value: s, label: s }))} />
        </span>
      </div>
      <LoadingOrError loading={dispatches.loading} error={dispatches.error} reload={dispatches.reload} />
      {!dispatches.loading && !dispatches.error && (
        rows.length === 0
          ? <p className="empty-state">Nenhum disparo aqui — o público não tinha telefone cadastrado ou o filtro escondeu todos.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[640px]">
              <thead><tr><th>Destinatário</th><th>Telefone</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{str(r.recipientName)}</td>
                    <td>{str(r.phone)}</td>
                    <td><StatusPill status={str(r.status)} /></td>
                    <td>
                      <span className="flex gap-1 flex-wrap">
                        <a className="btn-ghost btn-icon-sm" href={waLink(str(r.phone), str(r.message))} target="_blank" rel="noreferrer"
                          onClick={() => { if (str(r.status) !== "Enviado") mark(r, "Enviado"); }}>
                          <MessageCircle size={14} />WhatsApp
                        </a>
                        {!["Enviado", "Entregue", "Lido"].includes(str(r.status))
                          ? <button className="btn-ghost btn-icon-sm" onClick={() => mark(r, "Enviado")}><Check size={14} />Marcar enviado</button>
                          : str(r.status) === "Enviado" && !str(r.providerMessageId)
                            ? <button className="btn-ghost btn-icon-sm" onClick={() => mark(r, "Pendente")}>Desfazer</button>
                            : null}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
    </div>
  );
}

/** Custo por mensagem entregue no Brasil (referência dez/2026). */
const CUSTO_MENSAGEM: Record<string, number> = { marketing: 0.3217, utilidade: 0.035 };
function custoMensagem(categoria?: string): number {
  return CUSTO_MENSAGEM[categoria ?? "marketing"] ?? CUSTO_MENSAGEM.marketing;
}
/** Custo unitário com 4 casas (R$ 0,3217), sem arredondar para centavos. */
function brlUnitario(v: number): string {
  return "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}

type WaChecklistItem = { chave: string; rotulo: string; ok: boolean; detalhe: string };
type WaState = { configurado: boolean; categoria: string; faltando: string[] };

/**
 * Configuração do WhatsApp oficial (Cloud API da Meta) da unidade: ids do
 * número/WABA/template e checklist. O token fica só no servidor
 * (WHATSAPP_TOKEN). Pode usar o mesmo WABA/número do ByteCrew.
 */
function WhatsAppConfigPanel({ onState }: { onState: (s: WaState) => void }) {
  const [open, setOpen] = useState(false);
  const [checklist, setChecklist] = useState<WaChecklistItem[]>([]);
  const [tokenPresente, setTokenPresente] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ categoria: "marketing", templateIdioma: "pt_BR" });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  function apply(j: Record<string, unknown>) {
    const c = (j.config ?? {}) as Record<string, unknown>;
    setChecklist((j.checklist ?? []) as WaChecklistItem[]);
    setTokenPresente(j.tokenPresente === true);
    setForm({
      phoneNumberId: str(c.phoneNumberId), wabaId: str(c.wabaId),
      displayNumber: str(c.displayNumber), templatePadrao: str(c.templatePadrao),
      templateIdioma: str(c.templateIdioma) || "pt_BR",
      categoria: str(c.categoria) || "marketing",
    });
    onState({
      configurado: j.configurado === true,
      categoria: str(c.categoria) || "marketing",
      faltando: Array.isArray(j.faltando) ? (j.faltando as string[]) : [],
    });
    setLoaded(true);
  }

  useEffect(() => {
    fetch("/api/whatsapp/config")
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(str(j.error)); return j; })
      .then(apply)
      .catch((e) => toast(e instanceof Error && e.message ? e.message : "Falha ao carregar a configuração do WhatsApp.", "err"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const configurado = checklist.length > 0 && !checklist.some((i) => !i.ok && ["numero", "template", "token"].includes(i.chave));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await run(async () => {
      const r = await fetch("/api/whatsapp/config", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(str(j.error) || "Não foi possível salvar.");
      apply(j);
    }, "Configuração do WhatsApp salva.");
    setSaving(false);
  }

  return (
    <section className="border border-slate-200 rounded-card p-4 mb-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
          <ShieldCheck size={16} />WhatsApp oficial (Cloud API da Meta)
          {loaded && (
            <span className={`pill ${configurado ? "pill-success" : "pill-warning"}`}>
              {configurado ? "Configurado" : "Não configurado"}
            </span>
          )}
        </h3>
        <button className="btn-ghost btn-icon-sm" onClick={() => setOpen(!open)}>
          {open ? "Fechar configuração" : "Configurar número e template"}
        </button>
      </div>
      <p className="text-sm text-slate-500 mt-2">
        Para funcionar o zap automático: número dedicado registrado na Cloud API (pode ser o mesmo
        WABA/número do ByteCrew), empresa verificada com pagamento na Meta, template aprovado e
        opt-in dos pacientes. Custo por mensagem entregue: marketing {brlUnitario(CUSTO_MENSAGEM.marketing)},
        utilidade {brlUnitario(CUSTO_MENSAGEM.utilidade)} (conversa de serviço: 1.000 grátis/mês por número).
        Token só no servidor (variável WHATSAPP_TOKEN) — nunca nesta tela.
      </p>
      {open && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <form onSubmit={save} className="space-y-3">
            <Field label="Phone Number ID" hint="ID do número no painel da Meta (WhatsApp > Configuração da API).">
              <TextInput value={form.phoneNumberId ?? ""} onChange={set("phoneNumberId")} placeholder="Ex.: 123456789012345" />
            </Field>
            <Field label="WABA ID" hint="ID da conta do WhatsApp Business.">
              <TextInput value={form.wabaId ?? ""} onChange={set("wabaId")} />
            </Field>
            <Field label="Número exibido" hint="Só para identificação na tela.">
              <TextInput value={form.displayNumber ?? ""} onChange={set("displayNumber")} placeholder="+55 37 99999-0000" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Template aprovado" hint="Nome exato, com {{1}} = primeiro nome.">
                <TextInput value={form.templatePadrao ?? ""} onChange={set("templatePadrao")} placeholder="Ex.: retorno_limpeza" />
              </Field>
              <Field label="Idioma do template">
                <TextInput value={form.templateIdioma ?? "pt_BR"} onChange={set("templateIdioma")} />
              </Field>
            </div>
            <Field label="Categoria do template" hint={`Marketing ${brlUnitario(CUSTO_MENSAGEM.marketing)}/mensagem entregue · Utilidade ${brlUnitario(CUSTO_MENSAGEM.utilidade)}/mensagem entregue.`}>
              <Pick label="Categoria" value={form.categoria ?? "marketing"} onChange={set("categoria")}
                options={[
                  { value: "marketing", label: `Marketing — ${brlUnitario(CUSTO_MENSAGEM.marketing)}/mensagem` },
                  { value: "utilidade", label: `Utilidade — ${brlUnitario(CUSTO_MENSAGEM.utilidade)}/mensagem` },
                ]} />
            </Field>
            <button type="submit" disabled={saving} className="btn-primary">
              <Check size={16} />{saving ? "Salvando..." : "Salvar configuração"}
            </button>
            <p className="text-xs text-slate-500">
              Webhook de entregue/lido: cadastre no painel da Meta a URL pública
              {" "}<code>/api/whatsapp/webhook</code> com o mesmo valor da variável
              {" "}<code>WHATSAPP_VERIFY_TOKEN</code> do servidor.
            </p>
          </form>
          <div>
            <h4 className="font-medium text-slate-800 mb-2">Checklist</h4>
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
              Token no servidor: <strong>{tokenPresente ? "presente" : "ausente"}</strong> (o valor nunca aparece aqui).
              Sem configuração completa, a campanha continua funcionando pelo link wa.me manual.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
