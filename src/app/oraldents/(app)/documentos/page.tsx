"use client";
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { Download, FileUp, Printer } from "lucide-react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import CrudTable from "@/components/CrudTable";
import Drawer from "@/components/Drawer";
import { SelectBusca } from "@/components/SelectBusca";
import { fmtDate } from "@/lib/utils";
import { printSheet } from "@/lib/print";
import { toast } from "@/lib/toast";

const BLOCKS = ["Atestados", "Receitas", "Imprime Documentos", "Anexar Documentos", "Contratos"];
const DOC_COLS = [
  { key: "title", label: "Título" }, { key: "kind", label: "Tipo" },
  { key: "fileName", label: "Arquivo" }, { key: "status", label: "Status" }, { key: "createdAt", label: "Criado em" },
];
const KIND_BY_BLOCK: Record<string, string> = {
  "Atestados": "Atestado", "Receitas": "Receita", "Contratos": "Contrato", "Anexar Documentos": "Anexo",
};
const KINDS = ["Atestado", "Receita", "Contrato", "Anexo", "Documento"];
const MAX_FILE_BYTES = 700 * 1024;

type Doc = {
  id?: string; title?: string; kind?: string; content?: string; fileName?: string;
  clientId?: string; templateId?: string; status?: string; createdAt?: string;
};
type Client = { id: string; name: string; phone?: string };
type Template = { id: string; name: string; kind?: string; content?: string };
type Signature = { documentTitle?: string; signerName?: string; status?: string; signedAt?: string; signatureData?: string; contentHash?: string };

async function fetchAll<T>(model: string): Promise<T[]> {
  const page = async (n: number) => {
    const r = await fetch(`/api/crud/${model}?take=500&page=${n}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Não foi possível carregar.");
    return j as { rows: T[]; total: number };
  };
  const first = await page(1);
  const pages = Math.min(10, Math.ceil((first.total || 0) / 500));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
  return [first, ...rest].flatMap((j) => j.rows || []);
}

/** Folha do documento pronta para imprimir, com a assinatura digital
 *  registrada para ele (quando houver) e download do anexo. */
function DocumentoParaImprimir({ doc, unitName, clientName, onClose }: { doc: Doc; unitName: string; clientName: string; onClose: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [signature, setSignature] = useState<Signature | null>(null);
  const isFile = (doc.content ?? "").startsWith("data:");
  useEffect(() => {
    fetchAll<Signature>("digitalSignatures")
      .then((rows) => setSignature(rows.find((r) => r.documentTitle === doc.title && r.status === "Assinado") ?? null))
      .catch(() => setSignature(null));
  }, [doc.title]);
  return (
    <Drawer
      title={doc.title || "Documento"}
      subtitle={`${doc.kind || "Documento"}${clientName ? ` · ${clientName}` : ""}${doc.createdAt ? ` · ${fmtDate(doc.createdAt)}` : ""}`}
      onClose={onClose}
      size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={() => printSheet(sheetRef.current, doc.title || "Documento")} className="btn-primary flex-1"><Printer size={16} />Imprimir</button>
          {isFile && (
            <a href={doc.content} download={doc.fileName || "documento"} className="btn-ghost">
              <Download size={16} />Baixar arquivo
            </a>
          )}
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
        {clientName && <p className="text-sm text-slate-600 mt-1">Cliente: {clientName}</p>}
        {isFile ? (
          <p className="mt-5 text-sm text-slate-600">
            Arquivo anexado: <strong>{doc.fileName || "documento"}</strong> — use o botão Baixar arquivo para abrir o anexo.
            O conteúdo do arquivo não é impresso nesta folha.
          </p>
        ) : doc.content ? (
          <div className="mt-5 text-[15px] leading-7 text-slate-800 whitespace-pre-wrap">{doc.content}</div>
        ) : (
          <p className="mt-5 text-sm text-slate-500">
            Este documento ainda não tem conteúdo cadastrado{doc.fileName ? ` (arquivo: ${doc.fileName})` : ""}.
            Edite o registro e preencha o conteúdo ou anexe um arquivo.
          </p>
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
              Assinatura do responsável
            </div>
          )}
          <p className="print-meta mt-8 text-xs text-slate-400">
            {unitName ? `${unitName} · ` : ""}Impresso em {new Date().toLocaleString("pt-BR")}
          </p>
        </footer>
      </div>
    </Drawer>
  );
}

/**
 * Formulário próprio do documento: modelo com variáveis substituídas
 * ({cliente}, {data}, {unidade}, {titulo}), cliente em seletor gravando
 * o vínculo, e anexo de arquivo pequeno guardado no próprio registro
 * (base64) com download — sem fingir armazenamento externo.
 */
function DocumentoForm({ block, initial, unitName, onClose, onSaved }: {
  block: string; initial: Doc | null; unitName: string; onClose: () => void; onSaved: () => void;
}) {
  const fixedKind = KIND_BY_BLOCK[block];
  const [title, setTitle] = useState(initial?.title ?? "");
  const [kind, setKind] = useState(initial?.kind ?? fixedKind ?? "Documento");
  const [clientId, setClientId] = useState(initial?.clientId ?? "");
  const [templateId, setTemplateId] = useState(initial?.templateId ?? "");
  const [content, setContent] = useState((initial?.content ?? "").startsWith("data:") ? "" : initial?.content ?? "");
  const [fileName, setFileName] = useState(initial?.fileName ?? "");
  const [fileData, setFileData] = useState((initial?.content ?? "").startsWith("data:") ? initial!.content! : "");
  const [status, setStatus] = useState(initial?.status ?? "Ativo");
  const [clients, setClients] = useState<Client[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll<Client>("clients").then(setClients).catch(() => setClients([]));
    fetchAll<Template>("documentTemplates").then(setTemplates).catch(() => setTemplates([]));
  }, []);

  function applyTemplate(id: string) {
    setTemplateId(id);
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) return;
    const clientName = clients.find((c) => c.id === clientId)?.name ?? "{cliente}";
    const text = (tpl.content ?? "")
      .replaceAll("{cliente}", clientName)
      .replaceAll("{data}", new Date().toLocaleDateString("pt-BR"))
      .replaceAll("{unidade}", unitName || "Oraldents")
      .replaceAll("{titulo}", title || tpl.name);
    setContent(text);
    if (!title) setTitle(tpl.name);
    if (!fixedKind && tpl.kind) setKind(tpl.kind);
    toast(`Modelo "${tpl.name}" aplicado — revise o texto antes de salvar.`);
  }

  function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
    if (file.size > MAX_FILE_BYTES) {
      setFileData("");
      toast(`Arquivo maior que ${Math.round(MAX_FILE_BYTES / 1024)} KB: só o nome fica registrado, sem o conteúdo. Para guardar o arquivo, use um menor.`, "err");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { setFileData(String(reader.result ?? "")); toast("Arquivo anexado ao documento."); };
    reader.onerror = () => toast("Não foi possível ler o arquivo. Tente novamente.", "err");
    reader.readAsDataURL(file);
  }

  async function save() {
    if (!title.trim()) { toast("Informe o título do documento.", "err"); return; }
    if (block === "Anexar Documentos" && !fileName && !content.trim()) {
      toast("Anexe um arquivo ou escreva o conteúdo do documento.", "err"); return;
    }
    setSaving(true);
    const body = {
      title: title.trim(), kind: fixedKind ?? kind,
      content: fileData || content, fileName: fileName || null,
      clientId: clientId || null, templateId: templateId || null, status,
    };
    try {
      const r = await fetch(`/api/crud/documents${initial?.id ? `?id=${initial.id}` : ""}`, {
        method: initial?.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || "Não foi possível salvar o documento.");
      }
      toast(initial?.id ? "Documento atualizado." : "Documento criado.");
      onSaved();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha de conexão ao salvar. Tente novamente.", "err");
    }
    setSaving(false);
  }

  return (
    <Drawer
      title={initial?.id ? "Editar documento" : block === "Atestados" ? "Novo Atestado" : block === "Receitas" ? "Nova Receita" : block === "Contratos" ? "Novo Contrato" : "Novo Documento"}
      subtitle="Modelo, cliente e conteúdo ficam gravados no documento."
      onClose={onClose}
      size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={save} disabled={saving} className="btn-primary flex-1">{saving ? "Salvando..." : "Salvar"}</button>
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="field-label">Modelo
            <SelectBusca className="input-box mt-1.5" value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
              <option value="">Sem modelo (texto livre)</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.kind ? ` — ${t.kind}` : ""}</option>)}
            </SelectBusca>
          </label>
          <label className="field-label">Cliente
            <SelectBusca className="input-box mt-1.5" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Sem cliente vinculado</option>
              {clients.map((c) => (
                <optgroup key={c.id} label={c.phone || ""}><option value={c.id}>{c.name}</option></optgroup>
              ))}
            </SelectBusca>
          </label>
        </div>
        {templates.length === 0 && (
          <p className="text-xs text-slate-500">Nenhum modelo cadastrado ainda — modelos ficam em Configurações (Anamnese) e Assinaturas (Configurações). O texto pode ser escrito direto abaixo.</p>
        )}
        <p className="text-xs text-slate-500">Variáveis do modelo substituídas ao aplicar: {"{cliente}"}, {"{data}"}, {"{unidade}"}, {"{titulo}"}. Escolha o cliente antes do modelo para o nome entrar certo.</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="field-label">Título *
            <input className="input-box mt-1.5" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Atestado de comparecimento" />
          </label>
          {!fixedKind && (
            <label className="field-label">Tipo
              <SelectBusca className="input-box mt-1.5" value={kind} onChange={(e) => setKind(e.target.value)}>
                {KINDS.map((k) => <option key={k}>{k}</option>)}
              </SelectBusca>
            </label>
          )}
          <label className="field-label">Status
            <SelectBusca className="input-box mt-1.5" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option>Ativo</option><option>Arquivado</option>
            </SelectBusca>
          </label>
        </div>
        <label className="field-label">Conteúdo
          <textarea className="input-box mt-1.5" rows={9} value={content} onChange={(e) => setContent(e.target.value)}
            placeholder="Texto completo do documento, como vai sair na impressão..." />
        </label>
        <div className="border border-dashed border-slate-300 rounded-card p-4">
          <label className="field-label flex items-center gap-2"><FileUp size={16} />Anexar arquivo (até {Math.round(MAX_FILE_BYTES / 1024)} KB, guardado no registro)
            <input type="file" className="mt-2 block text-sm" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {fileName && (
            <p className="text-xs text-slate-500 mt-2">
              {fileName} — {fileData ? "conteúdo guardado, com download na folha do documento." : "só o nome registrado (arquivo grande demais para guardar aqui)."}
              <button className="text-red-600 ml-2" onClick={() => { setFileName(""); setFileData(""); }}>Remover</button>
            </p>
          )}
        </div>
      </div>
    </Drawer>
  );
}

function DocumentosPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const kind = active ? KIND_BY_BLOCK[active] : undefined;
  const [printing, setPrinting] = useState<Doc | null>(null);
  const [form, setForm] = useState<{ initial: Doc | null } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [unitName, setUnitName] = useState("");
  const [clientNames, setClientNames] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    fetch("/api/auth/unit").then((r) => r.json()).then((j) => setUnitName(j.name || "")).catch(() => {});
    fetchAll<Client>("clients").then((rows) => setClientNames(new Map(rows.map((c) => [c.id, c.name])))).catch(() => {});
  }, []);

  return (
    <div>
      <SectionHeader title="Documentos" icon={<ModuleIcon slug="documentos" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {active === "Imprime Documentos" && (
            <p className="text-sm text-slate-500 mb-4">
              Todos os documentos da unidade. Clique na impressora da linha para abrir a folha formatada e imprimir.
            </p>
          )}
          {active === "Anexar Documentos" && (
            <p className="text-sm text-slate-500 mb-4">
              Anexos da unidade: arquivo pequeno fica guardado no registro e pode ser baixado na folha do documento.
            </p>
          )}
          <CrudTable
            model="documents"
            columns={DOC_COLS}
            createLabel={active === "Atestados" ? "Novo Atestado" : active === "Receitas" ? "Nova Receita" : active === "Contratos" ? "Novo Contrato" : "Novo Documento"}
            kindFilter={kind}
            refreshKey={refreshKey}
            onCreate={() => setForm({ initial: null })}
            onEditRow={(row) => setForm({ initial: row as Doc })}
            onViewRow={(row) => setPrinting(row as Doc)}
            extraAction={(row) => (
              <button title="Imprimir" aria-label={`Imprimir ${String(row.title ?? "documento")}`} className="btn-icon btn-icon-sm"
                onClick={() => setPrinting(row as Doc)}>
                <Printer size={15} />
              </button>
            )}
          />
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={BLOCKS} onSelect={setActive} />
          <VoltarButton />
        </>
      )}
      {form && active && (
        <DocumentoForm block={active} initial={form.initial} unitName={unitName}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); setRefreshKey((k) => k + 1); }} />
      )}
      {printing && (
        <DocumentoParaImprimir doc={printing} unitName={unitName}
          clientName={printing.clientId ? clientNames.get(printing.clientId) ?? "" : ""}
          onClose={() => setPrinting(null)} />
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
