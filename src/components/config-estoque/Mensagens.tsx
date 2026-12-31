"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, MessageCircle, Plus, Send, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import CrudTable from "@/components/CrudTable";
import { toast } from "@/lib/toast";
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
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  const rows = campaigns.rows.filter((r) => str(r.name).toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <Note>
        Crie a campanha, escolha o público e gere os disparos. <strong>Não há provedor de SMS contratado</strong>:
        o envio é feito pelo WhatsApp, um destinatário por vez pelo link, e o sistema registra quem já foi enviado.
      </Note>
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
      {openId && <DispatchList campaignId={openId} />}
      {creating && (
        <NewCampaign onClose={() => setCreating(false)}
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

function NewCampaign({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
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

/** Disparos de uma campanha: link WhatsApp por pessoa + marcar enviado. */
function DispatchList({ campaignId }: { campaignId: string }) {
  const dispatches = useRows("messageDispatches", { campaignId });
  const [filter, setFilter] = useState("");
  const rows = dispatches.rows.filter((r) => !filter || str(r.status) === filter);
  const sent = dispatches.rows.filter((r) => str(r.status) === "Enviado").length;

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
        </h3>
        <span className="w-52">
          <Pick label="Filtrar status" value={filter} onChange={setFilter} placeholder="Todos os status"
            options={["Pendente", "Enviado", "Falhou"].map((s) => ({ value: s, label: s }))} />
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
                        {str(r.status) !== "Enviado"
                          ? <button className="btn-ghost btn-icon-sm" onClick={() => mark(r, "Enviado")}><Check size={14} />Marcar enviado</button>
                          : <button className="btn-ghost btn-icon-sm" onClick={() => mark(r, "Pendente")}>Desfazer</button>}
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
