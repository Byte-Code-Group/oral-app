"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive, ArchiveRestore, Download, FileUp, Mail, MessageCircle, Pencil,
  PenLine, Plus, Printer, Search, Trash2, X,
} from "lucide-react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import Drawer from "@/components/Drawer";
import Pagination from "@/components/Pagination";
import ConfirmDialog from "@/components/ConfirmDialog";
import LoadError from "@/components/LoadError";
import { SelectBusca } from "@/components/SelectBusca";
import { fmtDate } from "@/lib/utils";
import { maskPhone, onlyDigits } from "@/lib/masks";
import { printSheet } from "@/lib/print";
import { toast } from "@/lib/toast";

/**
 * Documentos não é cadastro solto: é emitir para um cliente (atestado,
 * receita, contrato), anexar arquivo do cliente e enviar a ele
 * (WhatsApp/e-mail, com registro do disparo), imprimir e assinar.
 * Ciclo de status: Emitido → Enviado → Assinado / Arquivado
 * (anexo recebido: Recebido → Enviado / Arquivado).
 */
const BLOCKS = ["Atestados", "Receitas", "Imprime Documentos", "Anexar Documentos", "Contratos"];
const KIND_BY_BLOCK: Record<string, string> = {
  "Atestados": "Atestado", "Receitas": "Receita", "Contratos": "Contrato", "Anexar Documentos": "Anexo",
};
const EMIT_KINDS = ["Atestado", "Receita", "Contrato", "Documento"];
const ANEXO_TIPOS = ["RG/CPF", "Exame", "Radiografia", "Termo assinado", "Outro"];
const STATUSES = ["Emitido", "Enviado", "Assinado", "Arquivado"];
const MAX_FILE_BYTES = 700 * 1024;

type Doc = {
  id: string; title?: string; kind?: string; content?: string; fileName?: string;
  clientId?: string; templateId?: string; status?: string; createdAt?: string;
};
type Client = { id: string; name: string; phone?: string; email?: string };
type Professional = { id: string; name: string; cro?: string };
type Template = { id: string; name: string; kind?: string; content?: string };
type Signature = { id: string; documentTitle?: string; signerName?: string; status?: string; signedAt?: string; signatureData?: string; contentHash?: string };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(path, {
    method, headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error || "Não foi possível concluir. Tente novamente.");
  return j as T;
}
async function fetchAll<T>(model: string): Promise<T[]> {
  const page = async (n: number) => api<{ rows: T[]; total: number }>(`/api/crud/${model}?take=500&page=${n}`);
  const first = await page(1);
  const pages = Math.min(10, Math.ceil((first.total || 0) / 500));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
  return [first, ...rest].flatMap((j) => j.rows || []);
}

/** Status exibido: legado "Ativo" vira Emitido; assinatura concluída manda. */
function statusOf(doc: Doc, signatures: Signature[]): string {
  const s = doc.status || "";
  if (s === "Arquivado") return "Arquivado";
  if (signatures.some((x) => x.documentTitle === doc.title && x.status === "Assinado")) return "Assinado";
  if (STATUSES.includes(s) || s === "Recebido") return s;
  return doc.kind === "Anexo" ? "Recebido" : "Emitido";
}
function statusPill(status: string): string {
  return status === "Assinado" ? "pill-success" : status === "Enviado" ? "pill-info"
    : status === "Arquivado" ? "pill-neutral" : "pill-warning";
}
/** Profissional responsável vai assinado no fim do conteúdo (sem coluna própria). */
function professionalOf(doc: Doc): string {
  const m = (doc.content ?? "").match(/\nResponsável: (.+)$/);
  return m ? m[1].trim() : "";
}
function anexoTipoOf(doc: Doc): string {
  const m = (doc.title ?? "").match(/^\[(.+?)\]\s*/);
  return m ? m[1] : "Anexo";
}
function waLink(phone: string, message: string): string {
  let d = onlyDigits(phone);
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(message)}`;
}

const SKELETONS: Record<string, string> = {
  Atestado: "Atesto, para os devidos fins, que {cliente} esteve em atendimento odontológico nesta clínica em {data}, necessitando de afastamento de suas atividades pelo período indicado abaixo.",
  Receita: "Paciente: {cliente}\nData: {data}\n\nPrescrição:\n1. \n\nOrientações: seguir a posologia indicada e retornar em caso de dor ou reação.",
  Contrato: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS ODONTOLÓGICOS\n\nContratante: {cliente}\nContratada: {unidade}\nData: {data}\n\nObjeto: tratamento odontológico conforme plano aprovado.\nValor e condições: \n\nAssinaturas ao final deste documento.",
  Documento: "{cliente}\n{data}\n\n",
};

/** Folha formatada: imprimir, baixar anexo e enviar ao cliente. */
function DocumentoFolha({ doc, unitName, client, signatures, onClose, onSend }: {
  doc: Doc; unitName: string; client?: Client; signatures: Signature[];
  onClose: () => void; onSend: (doc: Doc, channel: "WhatsApp" | "E-mail") => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const signature = signatures.find((r) => r.documentTitle === doc.title && r.status === "Assinado") ?? null;
  const isFile = (doc.content ?? "").startsWith("data:");
  const status = statusOf(doc, signatures);
  return (
    <Drawer
      title={doc.title || "Documento"}
      subtitle={`${doc.kind || "Documento"}${client ? ` · ${client.name}` : ""} · ${status}${doc.createdAt ? ` · ${fmtDate(doc.createdAt)}` : ""}`}
      onClose={onClose} size="xwide"
      footer={
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => printSheet(sheetRef.current, doc.title || "Documento")} className="btn-primary flex-1 min-w-32">
            <Printer size={16} />Imprimir
          </button>
          {isFile && (
            <a href={doc.content} download={doc.fileName || "documento"} className="btn-ghost">
              <Download size={16} />Baixar arquivo
            </a>
          )}
          <button onClick={() => onSend(doc, "WhatsApp")} className="btn-ghost"><MessageCircle size={16} />Enviar WhatsApp</button>
          <button onClick={() => onSend(doc, "E-mail")} className="btn-ghost"><Mail size={16} />Enviar e-mail</button>
          <button onClick={onClose} className="btn-ghost">Fechar</button>
        </div>
      }
    >
      <div ref={sheetRef} className="print-area bg-white border border-slate-200 rounded-card p-8 sm:p-12">
        <header className="flex items-center gap-3 pb-5 border-b-2 border-[var(--brand)]">
          <span className="logo w-10 h-10 rounded-[10px] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-lg">O</span>
          <span>
            <span className="block font-bold text-slate-900 leading-tight">Oraldents</span>
            <span className="block text-xs text-slate-500">{unitName || "Gestão odontológica"}</span>
          </span>
          <span className="ml-auto text-right print-meta">
            {doc.kind || "Documento"}
            {doc.createdAt && <span className="block">{fmtDate(doc.createdAt)}</span>}
          </span>
        </header>
        <h2 className="print-title text-xl font-bold text-slate-900 mt-8">{doc.title || "Documento"}</h2>
        {client && <p className="text-sm text-slate-600 mt-1">Cliente: {client.name}</p>}
        {isFile ? (
          <p className="mt-5 text-sm text-slate-600">
            Arquivo anexado: <strong>{doc.fileName || "documento"}</strong> — use Baixar arquivo para abrir,
            imprimir ou anexar na conversa com o cliente. O conteúdo do arquivo não sai nesta folha.
          </p>
        ) : doc.content ? (
          <div className="mt-5 text-[15px] leading-7 text-slate-800 whitespace-pre-wrap">{doc.content}</div>
        ) : (
          <p className="mt-5 text-sm text-slate-500">Documento sem conteúdo. Edite e preencha o texto ou anexe o arquivo.</p>
        )}
        <footer className="mt-16">
          {signature ? (
            <div>
              {signature.signatureData?.startsWith("data:image") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={signature.signatureData} alt="Assinatura" className="h-16 mb-1" />
              )}
              <div className="assinatura w-72 border-t border-slate-400 pt-2 text-sm text-slate-600">
                {signature.signerName || "Assinado digitalmente"}
                <span className="block text-xs text-slate-400">
                  Assinado digitalmente{signature.signedAt ? ` em ${new Date(signature.signedAt).toLocaleString("pt-BR")}` : ""}
                  {signature.contentHash ? ` · hash ${signature.contentHash.slice(0, 12)}…` : ""}
                </span>
              </div>
            </div>
          ) : (
            <div className="assinatura w-72 border-t border-slate-400 pt-2 text-sm text-slate-600">
              {professionalOf(doc) || "Assinatura do responsável"}
            </div>
          )}
          <p className="print-meta mt-8 text-xs text-slate-400">
            {unitName ? `${unitName} · ` : ""}Impresso em {new Date().toLocaleString("pt-BR")}
          </p>
        </footer>
      </div>
      <p className="text-xs text-slate-500 mt-3">
        Envio: a mensagem abre pronta no WhatsApp/e-mail do cliente e o disparo fica registrado.
        O arquivo em si vai anexado por você na conversa (baixe aqui e anexe lá) — o sistema não
        envia anexo automaticamente.
      </p>
    </Drawer>
  );
}

/**
 * Emitir documento para um cliente / anexar arquivo do cliente.
 * Cliente é obrigatório; atestado e receita exigem profissional
 * responsável. Modelo preenche o conteúdo com variáveis reais.
 */
function DocumentoForm({ block, initial, unitName, clients, professionals, templates, onClose, onSaved }: {
  block: string; initial: Doc | null; unitName: string;
  clients: Client[]; professionals: Professional[]; templates: Template[];
  onClose: () => void; onSaved: () => void;
}) {
  const isAnexo = block === "Anexar Documentos" || initial?.kind === "Anexo";
  const fixedKind = KIND_BY_BLOCK[block];
  const [kind, setKind] = useState(initial?.kind && initial.kind !== "Anexo" ? initial.kind : fixedKind && fixedKind !== "Anexo" ? fixedKind : "Documento");
  const [anexoTipo, setAnexoTipo] = useState(initial ? anexoTipoOf(initial) : ANEXO_TIPOS[0]);
  const [title, setTitle] = useState((initial?.title ?? "").replace(/^\[.+?\]\s*/, ""));
  const [clientId, setClientId] = useState(initial?.clientId ?? "");
  const [professionalId, setProfessionalId] = useState(() => {
    const name = initial ? professionalOf(initial).split(" — ")[0] : "";
    return professionals.find((p) => p.name === name)?.id ?? "";
  });
  const [templateId, setTemplateId] = useState(initial?.templateId ?? "");
  const [content, setContent] = useState((initial?.content ?? "").startsWith("data:") ? "" : initial?.content ?? "");
  const [validadeDias, setValidadeDias] = useState(() => {
    const m = (initial?.content ?? "").match(/Validade: (\d+) dia/);
    return m ? m[1] : "";
  });
  const [fileName, setFileName] = useState(initial?.fileName ?? "");
  const [fileData, setFileData] = useState((initial?.content ?? "").startsWith("data:") ? initial!.content! : "");
  const [status, setStatus] = useState(initial ? statusOf(initial, []) : isAnexo ? "Recebido" : "Emitido");
  const [saving, setSaving] = useState(false);
  const client = clients.find((c) => c.id === clientId);
  const professional = professionals.find((p) => p.id === professionalId);
  const kindTemplates = templates.filter((t) => !t.kind || t.kind === kind || t.kind === "Documento");

  function fillVars(text: string): string {
    return text
      .replaceAll("{cliente}", client?.name ?? "{cliente}")
      .replaceAll("{profissional}", professional?.name ?? "{profissional}")
      .replaceAll("{cro}", professional?.cro ?? "{cro}")
      .replaceAll("{data}", new Date().toLocaleDateString("pt-BR"))
      .replaceAll("{unidade}", unitName || "Oraldents")
      .replaceAll("{titulo}", title || kind);
  }
  function applyTemplate(id: string) {
    setTemplateId(id);
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) return;
    setContent(fillVars(tpl.content ?? ""));
    if (!title) setTitle(tpl.name);
    toast(`Modelo "${tpl.name}" aplicado — revise o texto antes de emitir.`);
  }
  function useSkeleton() {
    setTemplateId("");
    setContent(fillVars(SKELETONS[kind] ?? SKELETONS.Documento));
    if (!title) setTitle(kind === "Documento" ? "Documento" : `${kind} — ${client?.name ?? ""}`.trim());
  }
  function onFile(file: File | undefined) {
    if (!file) return;
    if (!/^(application\/pdf|image\/)/.test(file.type)) {
      toast("Anexo precisa ser PDF ou imagem (foto do documento, exame ou radiografia).", "err");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast(`Arquivo maior que ${Math.round(MAX_FILE_BYTES / 1024)} KB não cabe no registro. Reduza a foto/PDF e tente de novo.`, "err");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFileData(String(reader.result ?? ""));
      setFileName(file.name);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
      toast("Arquivo pronto para anexar.");
    };
    reader.onerror = () => toast("Não foi possível ler o arquivo. Tente novamente.", "err");
    reader.readAsDataURL(file);
  }

  async function save() {
    if (!clientId) { toast("Selecione o cliente — documento é emitido/anexado para um cliente.", "err"); return; }
    if (isAnexo && !fileData && !initial?.id) { toast("Escolha o arquivo (PDF ou imagem) para anexar.", "err"); return; }
    if (!isAnexo) {
      if ((kind === "Atestado" || kind === "Receita") && !professionalId) {
        toast(`Selecione o profissional responsável pelo ${kind.toLowerCase()}.`, "err"); return;
      }
      if (!content.trim()) { toast("Preencha o conteúdo do documento (ou aplique um modelo).", "err"); return; }
    }
    let finalContent = isAnexo ? fileData : content.trim();
    if (!isAnexo) {
      finalContent = fillVars(finalContent)
        .replace(/\nValidade: \d+ dia\(s\)[^\n]*/g, "")
        .replace(/\nResponsável: [^\n]*$/g, "")
        .trimEnd();
      if (kind === "Atestado" && validadeDias) {
        finalContent += `\nValidade: ${validadeDias} dia(s) a partir de ${new Date().toLocaleDateString("pt-BR")}.`;
      }
      if (professional) {
        finalContent += `\n\nResponsável: ${professional.name}${professional.cro ? ` — CRO ${professional.cro}` : ""}`;
      }
    }
    const finalTitle = isAnexo
      ? `[${anexoTipo}] ${title.trim() || fileName || anexoTipo}`
      : title.trim() || `${kind} — ${client?.name ?? ""}`.trim();
    setSaving(true);
    try {
      await api(`/api/crud/documents${initial?.id ? `?id=${initial.id}` : ""}`, initial?.id ? "PUT" : "POST", {
        title: finalTitle, kind: isAnexo ? "Anexo" : kind,
        content: finalContent, fileName: isAnexo ? fileName || null : null,
        clientId, templateId: templateId || null, status,
      });
      toast(initial?.id ? "Documento atualizado." : isAnexo ? "Arquivo anexado ao cliente." : `${kind} emitido para ${client?.name}.`);
      onSaved();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha ao salvar. Tente novamente.", "err");
    }
    setSaving(false);
  }

  const heading = initial?.id ? "Editar documento"
    : isAnexo ? "Anexar arquivo do cliente"
    : `Emitir ${kind.toLowerCase()}`;
  return (
    <Drawer
      title={heading}
      subtitle={isAnexo ? "Arquivo do cliente guardado no prontuário documental dele." : "Emitido para o cliente, pronto para imprimir, enviar e assinar."}
      onClose={onClose} size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={save} disabled={saving} className="btn-primary flex-1">
            {saving ? "Salvando..." : initial?.id ? "Salvar" : isAnexo ? "Anexar" : `Emitir ${kind.toLowerCase()}`}
          </button>
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="field-label">Cliente *
            <SelectBusca className="input-box mt-1.5" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Selecione o cliente</option>
              {clients.map((c) => (
                <optgroup key={c.id} label={[c.phone ? maskPhone(c.phone) : "", c.email ?? ""].filter(Boolean).join(" · ") || "sem contato"}>
                  <option value={c.id}>{c.name}</option>
                </optgroup>
              ))}
            </SelectBusca>
          </label>
          {isAnexo ? (
            <label className="field-label">Tipo do anexo *
              <SelectBusca className="input-box mt-1.5" value={anexoTipo} onChange={(e) => setAnexoTipo(e.target.value)}>
                {ANEXO_TIPOS.map((t) => <option key={t}>{t}</option>)}
              </SelectBusca>
            </label>
          ) : (
            <label className="field-label">Profissional responsável{(kind === "Atestado" || kind === "Receita") ? " *" : ""}
              <SelectBusca className="input-box mt-1.5" value={professionalId} onChange={(e) => setProfessionalId(e.target.value)}>
                <option value="">Selecione o profissional</option>
                {professionals.map((p) => (
                  <optgroup key={p.id} label={p.cro ? `CRO ${p.cro}` : "sem CRO cadastrado"}>
                    <option value={p.id}>{p.name}</option>
                  </optgroup>
                ))}
              </SelectBusca>
            </label>
          )}
        </div>
        {client && !client.phone && !client.email && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-card px-3 py-2">
            {client.name} não tem telefone nem e-mail no cadastro — dá para emitir e imprimir,
            mas o envio precisa do contato preenchido em Clientes.
          </p>
        )}
        {!isAnexo && professionals.length === 0 && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-card px-3 py-2">
            Nenhum profissional cadastrado nesta unidade — cadastre em Configurações &gt; Prestadores
            para emitir atestado/receita com responsável.
          </p>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="field-label">{isAnexo ? "Nome do anexo" : "Título"}
            <input className="input-box mt-1.5" value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder={isAnexo ? "Ex.: RG frente e verso" : `Ex.: ${kind} de comparecimento`} />
          </label>
          <label className="field-label">Status
            <SelectBusca className="input-box mt-1.5" value={status} onChange={(e) => setStatus(e.target.value)}>
              {(isAnexo ? ["Recebido", "Enviado", "Arquivado"] : STATUSES).map((s) => <option key={s}>{s}</option>)}
            </SelectBusca>
          </label>
          {!isAnexo && !fixedKind && (
            <label className="field-label">Tipo
              <SelectBusca className="input-box mt-1.5" value={kind} onChange={(e) => setKind(e.target.value)}>
                {EMIT_KINDS.map((k) => <option key={k}>{k}</option>)}
              </SelectBusca>
            </label>
          )}
          {!isAnexo && kind === "Atestado" && (
            <label className="field-label">Validade (dias de afastamento)
              <input className="input-box mt-1.5" inputMode="numeric" value={validadeDias}
                onChange={(e) => setValidadeDias(e.target.value.replace(/\D/g, "").slice(0, 3))}
                placeholder="Ex.: 2" />
            </label>
          )}
        </div>
        {isAnexo ? (
          <div className="border border-dashed border-slate-300 rounded-card p-4">
            <label className="field-label flex items-center gap-2">
              <FileUp size={16} />Arquivo PDF ou imagem (até {Math.round(MAX_FILE_BYTES / 1024)} KB, guardado no registro do cliente)
              <input type="file" accept="application/pdf,image/*" className="mt-2 block text-sm"
                onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            {fileName && (
              <p className="text-xs text-slate-500 mt-2">
                {fileName} — {fileData ? "pronto, com download e envio pela lista." : "sem conteúdo guardado."}
                <button className="text-red-600 ml-2" onClick={() => { setFileName(""); setFileData(""); }}>Remover</button>
              </p>
            )}
            <p className="text-xs text-slate-500 mt-2">
              Foto de RG/exame/radiografia ou PDF do termo assinado. Arquivo maior: reduza a foto
              ou divida o PDF antes de anexar.
            </p>
          </div>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 gap-3 items-end">
              <label className="field-label">Modelo
                <SelectBusca className="input-box mt-1.5" value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
                  <option value="">Sem modelo</option>
                  {kindTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.kind ? ` — ${t.kind}` : ""}</option>)}
                </SelectBusca>
              </label>
              <button type="button" className="btn-ghost justify-self-start" onClick={useSkeleton}>
                Usar texto padrão de {kind.toLowerCase()}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Variáveis substituídas pelos dados reais: {"{cliente}"}, {"{profissional}"}, {"{cro}"},
              {" {data}"}, {"{unidade}"}, {"{titulo}"}. Escolha cliente e profissional antes do modelo.
              {kindTemplates.length === 0 && " Nenhum modelo deste tipo ainda — modelos ficam em Configurações e Assinaturas."}
            </p>
            <label className="field-label">Conteúdo *
              <textarea className="input-box mt-1.5" rows={10} value={content} onChange={(e) => setContent(e.target.value)}
                placeholder={`Texto completo do ${kind.toLowerCase()}, como vai sair na impressão e no envio...`} />
            </label>
          </>
        )}
      </div>
    </Drawer>
  );
}

function DocumentosPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [signatures, setSignatures] = useState<Signature[]>([]);
  const [unit, setUnit] = useState<{ id: string; name: string }>({ id: "", name: "" });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [page, setPage] = useState(1);
  const [sheet, setSheet] = useState<Doc | null>(null);
  const [form, setForm] = useState<{ initial: Doc | null } | null>(null);
  const [deleting, setDeleting] = useState<Doc | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  async function load() {
    setLoading(true);
    try {
      const [d, c, p, t, s] = await Promise.all([
        fetchAll<Doc>("documents"), fetchAll<Client>("clients"),
        fetchAll<Professional>("professionals"), fetchAll<Template>("documentTemplates"),
        fetchAll<Signature>("digitalSignatures"),
      ]);
      setDocs(d); setClients(c); setProfessionals(p); setTemplates(t); setSignatures(s);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Não foi possível carregar os documentos.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    fetch("/api/auth/unit").then((r) => r.json())
      .then((j) => setUnit({ id: j.id || "", name: j.name || "" })).catch(() => {});
  }, []);
  useEffect(() => { setPage(1); setSearch(""); setStatusFilter("Todos"); }, [active]);

  const blockKind = active ? KIND_BY_BLOCK[active] : undefined;
  const filtered = docs.filter((d) => {
    if (blockKind && d.kind !== blockKind) return false;
    if (statusFilter !== "Todos" && statusOf(d, signatures) !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const clientName = d.clientId ? clientById.get(d.clientId)?.name ?? "" : "";
    return [d.title, d.kind, clientName, professionalOf(d), d.fileName]
      .some((v) => (v ?? "").toLowerCase().includes(q));
  }).sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  const perPage = 10;
  const pageRows = filtered.slice((page - 1) * perPage, page * perPage);

  async function patchDoc(doc: Doc, body: Record<string, unknown>) {
    await api(`/api/crud/documents?id=${doc.id}`, "PUT", body);
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, ...body } as Doc : d)));
    setSheet((prev) => (prev?.id === doc.id ? { ...prev, ...body } as Doc : prev));
  }

  /** Envia ao cliente: abre a conversa/mensagem pronta e registra o disparo. */
  async function send(doc: Doc, channel: "WhatsApp" | "E-mail") {
    const client = doc.clientId ? clientById.get(doc.clientId) : undefined;
    if (!client) { toast("Documento sem cliente vinculado — edite e selecione o cliente antes de enviar.", "err"); return; }
    const isFile = (doc.content ?? "").startsWith("data:");
    const firstName = client.name.split(" ")[0];
    const message = `Olá, ${firstName}! Aqui é da ${unit.name || "Oraldents"}. Segue o seu documento: ${doc.title || doc.kind || "Documento"}.`
      + (isFile ? " Vou anexar o arquivo aqui na conversa." : " O texto vai abaixo; se precisar impresso, é só pedir na recepção.")
      + (!isFile && doc.content ? `\n\n${doc.content}` : "");
    if (channel === "WhatsApp") {
      if (onlyDigits(client.phone ?? "").length < 10) {
        toast(`${client.name} não tem telefone válido no cadastro — preencha em Clientes para enviar pelo WhatsApp.`, "err");
        return;
      }
      window.open(waLink(client.phone!, message), "_blank", "noopener");
    } else {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email ?? "")) {
        toast(`${client.name} não tem e-mail válido no cadastro — preencha em Clientes para enviar por e-mail.`, "err");
        return;
      }
      window.open(`mailto:${client.email}?subject=${encodeURIComponent(`${doc.title || "Documento"} — ${unit.name || "Oraldents"}`)}&body=${encodeURIComponent(message)}`, "_blank", "noopener");
    }
    setBusyId(doc.id);
    try {
      await api("/api/crud/messageDispatches", "POST", {
        channel, recipientName: client.name,
        phone: channel === "WhatsApp" ? onlyDigits(client.phone ?? "") : client.email,
        message, status: "Enviado", unitId: unit.id || null,
      });
      const current = statusOf(doc, signatures);
      if (current !== "Assinado" && current !== "Arquivado") await patchDoc(doc, { status: "Enviado" });
      toast(channel === "WhatsApp"
        ? `Conversa aberta com ${client.name} — anexe o arquivo baixado, se houver, e envie. Disparo registrado.`
        : `E-mail aberto para ${client.email} — confira e envie. Disparo registrado.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Mensagem aberta, mas o registro do envio falhou.", "err");
    } finally {
      setBusyId(null);
    }
  }

  /** Cria (ou reaproveita) o registro de assinatura pendente do documento. */
  async function sign(doc: Doc) {
    const client = doc.clientId ? clientById.get(doc.clientId) : undefined;
    const signer = doc.kind === "Contrato" || doc.kind === "Anexo"
      ? client?.name
      : professionalOf(doc).split(" — ")[0] || client?.name;
    const existing = signatures.find((s) => s.documentTitle === doc.title && s.status !== "Cancelado");
    if (existing?.status === "Assinado") {
      await patchDoc(doc, { status: "Assinado" }).catch(() => {});
      toast("Documento já assinado digitalmente.");
      return;
    }
    if (existing) {
      toast("Assinatura já está pendente — conclua em Assinaturas Digitais > Gestão de Documentos.");
      return;
    }
    setBusyId(doc.id);
    try {
      const { row } = await api<{ row: Signature }>("/api/crud/digitalSignatures", "POST", {
        documentTitle: doc.title, signerName: signer || null,
        status: "Pendente", sourceBlock: "gestao-documentos", unitId: unit.id || null,
      });
      setSignatures((prev) => [row, ...prev]);
      toast(`Assinatura de "${doc.title}" criada como pendente — assine em Assinaturas Digitais > Gestão de Documentos.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não foi possível criar a assinatura.", "err");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleArchive(doc: Doc) {
    const next = statusOf(doc, signatures) === "Arquivado" ? (doc.kind === "Anexo" ? "Recebido" : "Emitido") : "Arquivado";
    setBusyId(doc.id);
    try {
      await patchDoc(doc, { status: next });
      toast(next === "Arquivado" ? "Documento arquivado." : "Documento desarquivado.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não foi possível arquivar.", "err");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(doc: Doc) {
    setBusyId(doc.id);
    try {
      await api(`/api/crud/documents?id=${doc.id}`, "DELETE");
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      toast("Documento excluído.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não foi possível excluir.", "err");
    } finally {
      setBusyId(null);
      setDeleting(null);
    }
  }

  const createLabel = active === "Atestados" ? "Emitir atestado"
    : active === "Receitas" ? "Emitir receita"
    : active === "Contratos" ? "Emitir contrato"
    : active === "Anexar Documentos" ? "Anexar arquivo"
    : "Emitir documento";
  const intro = active === "Imprime Documentos"
    ? "Central de impressão e envio: busque por cliente, título ou tipo, abra a folha, imprima, baixe o anexo ou envie ao cliente."
    : active === "Anexar Documentos"
      ? "Arquivos do cliente (RG/CPF, exame, radiografia, termo assinado) guardados no registro dele, com download e envio."
      : active
        ? `${active} emitidos para clientes desta unidade — imprimir, enviar pelo WhatsApp/e-mail, assinar e arquivar pela lista.`
        : "";

  return (
    <div>
      <SectionHeader title="Documentos" icon={<ModuleIcon slug="documentos" size={20} />} />
      {active ? (
        <InlineBlock
          title={active}
          onBack={() => setActive(null)}
          action={(
            <button className="btn-primary" onClick={() => setForm({ initial: null })}>
              <Plus size={16} />{createLabel}
            </button>
          )}
        >
          <p className="text-sm text-slate-500 mb-4">{intro}</p>
          <div className="filter-panel grid grid-cols-1 sm:grid-cols-[1fr_220px_auto] gap-3 items-end mb-4">
            <label className="field-label">Buscar
              <span className="relative block mt-1.5">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input className="input-box pl-9" value={search} placeholder="Cliente, título, tipo, profissional..."
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              </span>
            </label>
            <label className="field-label">Status
              <SelectBusca className="input-box mt-1.5" value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                <option>Todos</option>
                {[...STATUSES, "Recebido"].map((s) => <option key={s}>{s}</option>)}
              </SelectBusca>
            </label>
            <button className="btn-ghost justify-self-start" onClick={() => { setSearch(""); setStatusFilter("Todos"); setPage(1); }}>
              <X size={15} />Limpar
            </button>
          </div>
          {loading ? (
            <div className="skeleton" aria-label="Carregando">{[0, 1, 2].map((i) => <div key={i} className="skeleton-row" />)}</div>
          ) : loadError ? (
            <div className="empty-state">
              <LoadError>{loadError}</LoadError>
              <button className="btn-ghost mt-3" onClick={load}>Tentar novamente</button>
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data-table min-w-[820px]">
                  <thead>
                    <tr>
                      <th>Documento</th><th>Cliente</th><th>Tipo</th><th>Status</th><th>Data</th>
                      <th className="text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="empty-cell">
                          {active === "Anexar Documentos"
                            ? "Nenhum arquivo anexado ainda. Use Anexar arquivo e vincule ao cliente."
                            : `Nenhum documento aqui ainda. Use ${createLabel} para gerar o primeiro para um cliente.`}
                        </td>
                      </tr>
                    ) : pageRows.map((doc) => {
                      const client = doc.clientId ? clientById.get(doc.clientId) : undefined;
                      const status = statusOf(doc, signatures);
                      const isFile = (doc.content ?? "").startsWith("data:");
                      return (
                        <tr key={doc.id}>
                          <td>
                            <button className="font-medium text-slate-900 hover:text-blue-700 text-left" onClick={() => setSheet(doc)}>
                              {(doc.title || "Documento").replace(/^\[.+?\]\s*/, "")}
                            </button>
                            {(professionalOf(doc) || doc.fileName) && (
                              <span className="block text-xs text-slate-400">
                                {professionalOf(doc) || doc.fileName}
                              </span>
                            )}
                          </td>
                          <td>
                            {client ? (
                              <>
                                {client.name}
                                <span className="block text-xs text-slate-400">
                                  {[client.phone ? maskPhone(client.phone) : "", client.email ?? ""].filter(Boolean).join(" · ") || "sem contato"}
                                </span>
                              </>
                            ) : <span className="text-slate-400">Sem cliente</span>}
                          </td>
                          <td>{doc.kind === "Anexo" ? anexoTipoOf(doc) : doc.kind || "Documento"}</td>
                          <td><span className={`pill ${statusPill(status)}`}>{status}</span></td>
                          <td>{doc.createdAt ? fmtDate(doc.createdAt) : "—"}</td>
                          <td>
                            <span className="flex justify-end gap-1">
                              <button title="Imprimir" aria-label={`Imprimir ${doc.title ?? "documento"}`}
                                className="btn-icon btn-icon-sm" onClick={() => setSheet(doc)}>
                                <Printer size={15} />
                              </button>
                              {isFile && (
                                <a title="Baixar arquivo" aria-label={`Baixar ${doc.fileName ?? "arquivo"}`}
                                  className="btn-icon btn-icon-sm" href={doc.content} download={doc.fileName || "documento"}>
                                  <Download size={15} />
                                </a>
                              )}
                              <button title="Enviar pelo WhatsApp" aria-label="Enviar pelo WhatsApp"
                                className="btn-icon btn-icon-sm" disabled={busyId === doc.id} onClick={() => send(doc, "WhatsApp")}>
                                <MessageCircle size={15} />
                              </button>
                              <button title="Enviar por e-mail" aria-label="Enviar por e-mail"
                                className="btn-icon btn-icon-sm" disabled={busyId === doc.id} onClick={() => send(doc, "E-mail")}>
                                <Mail size={15} />
                              </button>
                              <button title="Assinar" aria-label="Assinar documento"
                                className="btn-icon btn-icon-sm" disabled={busyId === doc.id} onClick={() => sign(doc)}>
                                <PenLine size={15} />
                              </button>
                              <button title="Editar" aria-label="Editar documento"
                                className="btn-icon btn-icon-sm" onClick={() => setForm({ initial: doc })}>
                                <Pencil size={15} />
                              </button>
                              <button title={status === "Arquivado" ? "Desarquivar" : "Arquivar"}
                                aria-label={status === "Arquivado" ? "Desarquivar" : "Arquivar"}
                                className="btn-icon btn-icon-sm" disabled={busyId === doc.id} onClick={() => toggleArchive(doc)}>
                                {status === "Arquivado" ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                              </button>
                              <button title="Excluir" aria-label="Excluir documento"
                                className="btn-icon btn-icon-sm" onClick={() => setDeleting(doc)}>
                                <Trash2 size={15} />
                              </button>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
                <span>{filtered.length} {filtered.length === 1 ? "documento" : "documentos"} · 10 por página</span>
                <Pagination page={page} totalPages={Math.max(1, Math.ceil(filtered.length / perPage))} onPage={setPage} />
              </div>
            </>
          )}
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={BLOCKS} onSelect={setActive} />
          <VoltarButton />
        </>
      )}
      {form && active && (
        <DocumentoForm
          block={active} initial={form.initial} unitName={unit.name}
          clients={clients} professionals={professionals} templates={templates}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}
      {sheet && (
        <DocumentoFolha
          doc={sheet} unitName={unit.name}
          client={sheet.clientId ? clientById.get(sheet.clientId) : undefined}
          signatures={signatures}
          onClose={() => setSheet(null)}
          onSend={send}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Excluir documento"
          message={`Excluir "${deleting.title || "documento"}"? O registro e o anexo guardado somem da lista do cliente.`}
          busy={busyId === deleting.id}
          onConfirm={() => remove(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

export default function DocumentosPageWrapper() {
  return (
    <Suspense>
      <DocumentosPage />
    </Suspense>
  );
}
