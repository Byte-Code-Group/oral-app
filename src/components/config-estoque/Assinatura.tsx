"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Eraser, PenLine, Plus, Printer } from "lucide-react";
import Drawer from "@/components/Drawer";
import CrudTable from "@/components/CrudTable";
import { printSheet } from "@/lib/print";
import { fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { apiSave, currentUnit, fetchAll, run, sha256, str, type Row } from "./api";
import { Field, Note, Pick, SheetHeader, TextInput, rowOptions } from "./ui";

/**
 * Assinatura de verdade: o assinante desenha no canvas (ou digita o nome
 * como assinatura), grava a imagem/texto, a data e o SHA-256 do conteúdo
 * + assinante + data. Sem certificado ICP-Brasil — é assinatura eletrônica
 * interna, com hash para conferir se o conteúdo mudou depois.
 */
export function SignDrawer({ row, content, onClose, onDone }: {
  row: Row; content: string; onClose: () => void; onDone: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [mode, setMode] = useState<"desenho" | "digitado">("desenho");
  const [signer, setSigner] = useState(str(row.signerName));
  const [typed, setTyped] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [saving, setSaving] = useState(false);

  function pos(e: React.PointerEvent) {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  }
  function start(e: React.PointerEvent) {
    const ctx = canvasRef.current!.getContext("2d")!;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    drawing.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent) {
    if (!drawing.current) return;
    const ctx = canvasRef.current!.getContext("2d")!;
    const p = pos(e);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0f2a6b";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    setHasInk(true);
  }
  function clear() {
    const c = canvasRef.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setHasInk(false);
  }

  async function sign() {
    if (!signer.trim()) { toast("Informe o nome do assinante.", "err"); return; }
    const signatureData = mode === "desenho"
      ? (hasInk ? canvasRef.current!.toDataURL("image/png") : "")
      : typed.trim() ? `texto:${typed.trim()}` : "";
    if (!signatureData) { toast(mode === "desenho" ? "Desenhe a assinatura no quadro." : "Digite a assinatura.", "err"); return; }
    setSaving(true);
    const signedAt = new Date().toISOString();
    const contentHash = await sha256(`${str(row.documentTitle)}\n${content}\n${signer.trim()}\n${signedAt}`);
    const ok = await run(async () => {
      await apiSave("digitalSignatures", {
        signerName: signer.trim(), status: "Assinado", signedAt, signatureData, contentHash,
      }, row.id);
    }, "Documento assinado.");
    setSaving(false);
    if (ok) { onDone(); onClose(); }
  }

  return (
    <Drawer title={`Assinar — ${str(row.documentTitle)}`} subtitle="Assinatura eletrônica interna com registro de data e hash do conteúdo."
      onClose={onClose} size="wide"
      footer={
        <div className="flex gap-2">
          <button onClick={sign} disabled={saving} className="btn-primary flex-1"><PenLine size={16} />{saving ? "Assinando..." : "Assinar documento"}</button>
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <div className="space-y-4">
        <div className="bg-slate-50 border border-slate-200 rounded-card p-4 max-h-56 overflow-y-auto">
          <p className="font-semibold text-slate-800">{str(row.documentTitle)}</p>
          {content
            ? <div className="mt-2 text-sm leading-6 text-slate-700 whitespace-pre-wrap">{content}</div>
            : <p className="mt-2 text-sm text-slate-500">Documento sem conteúdo cadastrado — a assinatura vale pelo título acima. Para assinar texto completo, gere a partir de um modelo com conteúdo.</p>}
        </div>
        <Field label="Nome do assinante" required>
          <TextInput value={signer} onChange={setSigner} placeholder="Nome completo" required />
        </Field>
        <div className="tab-group">
          <button type="button" className={`tab-pill ${mode === "desenho" ? "active" : ""}`} onClick={() => setMode("desenho")}>Desenhar</button>
          <button type="button" className={`tab-pill ${mode === "digitado" ? "active" : ""}`} onClick={() => setMode("digitado")}>Digitar</button>
        </div>
        {mode === "desenho" ? (
          <div>
            <canvas ref={canvasRef} width={720} height={220}
              className="w-full h-44 bg-white border border-dashed border-slate-300 rounded-card touch-none cursor-crosshair"
              onPointerDown={start} onPointerMove={move} onPointerUp={() => { drawing.current = false; }} />
            <button type="button" onClick={clear} className="btn-ghost mt-2"><Eraser size={15} />Limpar desenho</button>
          </div>
        ) : (
          <Field label="Assinatura digitada" required hint="Fica gravada como texto, junto do nome e da data.">
            <input className="input-box mt-1.5 text-xl" style={{ fontFamily: "cursive" }} value={typed}
              onChange={(e) => setTyped(e.target.value)} placeholder="Assine digitando" />
          </Field>
        )}
        <p className="text-xs text-slate-500">
          Ao assinar, gravamos a assinatura, a data/hora e o hash SHA-256 do conteúdo. Se o texto mudar depois, o hash não bate.
          Não é certificado digital ICP-Brasil.
        </p>
      </div>
    </Drawer>
  );
}

/** Folha do documento assinado, pronta para imprimir com assinatura e hash. */
export function SignedSheet({ row, content, unitName, onClose }: {
  row: Row; content: string; unitName: string; onClose: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const sig = str(row.signatureData);
  return (
    <Drawer title={str(row.documentTitle)} subtitle="Documento assinado" onClose={onClose} size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={() => printSheet(sheetRef.current, str(row.documentTitle))} className="btn-primary flex-1"><Printer size={16} />Imprimir</button>
          <button onClick={onClose} className="btn-ghost">Fechar</button>
        </div>
      }>
      <div ref={sheetRef} className="print-area bg-white border border-slate-200 rounded-card p-8 sm:p-12">
        <SheetHeader unitName={unitName} right={<>{str(row.status)}{row.signedAt ? <span className="block">{fmtDate(str(row.signedAt))}</span> : null}</>} />
        <h2 className="text-xl font-bold text-slate-900 mt-8">{str(row.documentTitle)}</h2>
        {content
          ? <div className="mt-5 text-[15px] leading-7 text-slate-800 whitespace-pre-wrap">{content}</div>
          : <p className="mt-5 text-sm text-slate-500">Documento sem conteúdo cadastrado.</p>}
        <footer className="mt-16">
          {sig.startsWith("data:image")
            ? <img src={sig} alt={`Assinatura de ${str(row.signerName)}`} className="h-20 object-contain" />
            : sig.startsWith("texto:")
              ? <p className="text-2xl text-slate-800" style={{ fontFamily: "cursive" }}>{sig.slice(6)}</p>
              : null}
          <div className="assinatura w-72 border-t border-slate-400 pt-2 text-sm text-slate-600">
            {str(row.signerName) || "Assinante"}
            {row.signedAt ? <span className="block text-xs">Assinado em {new Date(str(row.signedAt)).toLocaleString("pt-BR")}</span> : null}
          </div>
          {str(row.contentHash) && (
            <p className="print-meta mt-8 text-xs text-slate-400 break-all">Hash SHA-256 do conteúdo: {str(row.contentHash)}</p>
          )}
        </footer>
      </div>
    </Drawer>
  );
}

/**
 * Gestão de assinaturas de um bloco (Gestão de Documentos, Responsável da
 * Unidade, Responsável Técnico): criar a partir de documento/modelo,
 * assinar de verdade, imprimir assinado, cancelar.
 */
export function SignatureManager({ scope, note, defaultTitle }: { scope: string; note: string; defaultTitle?: string }) {
  const [refresh, setRefresh] = useState(0);
  const [signing, setSigning] = useState<Row | null>(null);
  const [printing, setPrinting] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [unitName, setUnitName] = useState("");
  const [contents, setContents] = useState<Record<string, string>>({});

  useEffect(() => { currentUnit().then((u) => setUnitName(u.name)); }, []);

  /** Conteúdo do documento/modelo com esse título (para assinar e imprimir o texto). */
  async function contentFor(row: Row): Promise<string> {
    const title = str(row.documentTitle);
    if (contents[title] !== undefined) return contents[title];
    let content = "";
    try {
      const [docs, tpls] = await Promise.all([
        fetchAll("documents", { q: title }),
        fetchAll("documentTemplates", { q: title }),
      ]);
      content = str(docs.find((d) => str(d.title) === title)?.content)
        || str(tpls.find((t) => str(t.name) === title)?.content);
    } catch { content = ""; }
    setContents((c) => ({ ...c, [title]: content }));
    return content;
  }

  const [signContent, setSignContent] = useState("");
  const [printContent, setPrintContent] = useState("");

  return (
    <div>
      <Note>{note}</Note>
      <CrudTable
        model="digitalSignatures"
        scopeFilter={scope}
        refreshKey={refresh}
        createLabel="Novo documento para assinar"
        onCreate={() => setCreating(true)}
        columns={[
          { key: "documentTitle", label: "Documento" },
          { key: "signerName", label: "Assinante" },
          { key: "status", label: "Status" },
          { key: "signedAt", label: "Assinado em" },
        ]}
        fields={[
          { key: "documentTitle", label: "Documento" },
          { key: "signerName", label: "Assinante" },
        ]}
        extraAction={(row) => (
          <>
            {str(row.status) !== "Assinado" && (
              <button title="Assinar" aria-label={`Assinar ${str(row.documentTitle)}`} className="btn-icon btn-icon-sm"
                onClick={async () => { setSignContent(await contentFor(row as Row)); setSigning(row as Row); }}>
                <PenLine size={15} />
              </button>
            )}
            <button title="Imprimir" aria-label={`Imprimir ${str(row.documentTitle)}`} className="btn-icon btn-icon-sm"
              onClick={async () => { setPrintContent(await contentFor(row as Row)); setPrinting(row as Row); }}>
              <Printer size={15} />
            </button>
          </>
        )}
      />
      {creating && (
        <NewSignature scope={scope} defaultTitle={defaultTitle} onClose={() => setCreating(false)}
          onDone={() => { setCreating(false); setRefresh((r) => r + 1); }} />
      )}
      {signing && (
        <SignDrawer row={signing} content={signContent} onClose={() => setSigning(null)}
          onDone={() => setRefresh((r) => r + 1)} />
      )}
      {printing && (
        <SignedSheet row={printing} content={printContent} unitName={unitName} onClose={() => setPrinting(null)} />
      )}
    </div>
  );
}

/** Novo documento para assinar: de um documento cadastrado, de um modelo ou título livre. */
function NewSignature({ scope, defaultTitle, onClose, onDone }: {
  scope: string; defaultTitle?: string; onClose: () => void; onDone: () => void;
}) {
  const [title, setTitle] = useState(defaultTitle ?? "");
  const [signer, setSigner] = useState("");
  const [docs, setDocs] = useState<Row[]>([]);
  const [tpls, setTpls] = useState<Row[]>([]);
  const [people, setPeople] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([fetchAll("documents"), fetchAll("documentTemplates"), fetchAll("clients"), fetchAll("professionals")])
      .then(([d, t, c, p]) => { setDocs(d); setTpls(t); setPeople([...c, ...p]); })
      .catch(() => toast("Não foi possível carregar documentos e pessoas.", "err"));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { toast("Escolha ou digite o documento.", "err"); return; }
    setSaving(true);
    const unit = await currentUnit();
    const ok = await run(async () => {
      await apiSave("digitalSignatures", {
        documentTitle: title.trim(), signerName: signer.trim() || null,
        status: "Pendente", sourceBlock: scope, unitId: unit.id || null,
      });
    }, "Documento criado para assinatura.");
    setSaving(false);
    if (ok) onDone();
  }

  const titleOptions = [
    ...docs.map((d) => ({ value: str(d.title), label: str(d.title), sub: `Documento · ${str(d.kind)}` })),
    ...tpls.map((t) => ({ value: str(t.name), label: str(t.name), sub: `Modelo · ${str(t.kind)}` })),
  ];

  return (
    <Drawer title="Novo documento para assinar" subtitle="Escolha um documento ou modelo — o conteúdo dele é o que será assinado."
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="nova-assinatura" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Criar"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="nova-assinatura" onSubmit={save} className="space-y-4">
        <Field label="Documento" required hint="Busque nos documentos/modelos ou digite um título novo.">
          <Pick label="Documento" value={title} onChange={setTitle} options={titleOptions} allowCustom required
            placeholder="Buscar documento ou modelo..." />
        </Field>
        <Field label="Assinante" hint="Cliente ou prestador cadastrado, ou digite o nome.">
          <Pick label="Assinante" value={signer} onChange={setSigner} allowCustom
            options={rowOptions(people, "name", "phone")} placeholder="Buscar assinante..." />
        </Field>
      </form>
    </Drawer>
  );
}

/** Modelos que geram documento para assinar (Assinaturas > Configurações). */
export function SignatureTemplates() {
  const [refresh, setRefresh] = useState(0);
  const [generating, setGenerating] = useState<Row | null>(null);
  return (
    <div>
      <Note>
        Modelos de texto para assinatura. O botão <strong>Gerar para assinar</strong> cria o documento na
        Gestão de Documentos já com este conteúdo — é lá que a pessoa assina de verdade.
      </Note>
      <CrudTable
        model="documentTemplates"
        scopeFilter="assinaturas-configuracoes"
        refreshKey={refresh}
        createLabel="Novo modelo"
        columns={[{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }]}
        fields={[
          { key: "name", label: "Nome" },
          { key: "kind", label: "Tipo", options: ["Contrato", "Termo", "Autorização", "Atestado", "Receita", "Outro"], allowCustom: true },
          { key: "content", label: "Conteúdo do documento", type: "textarea" },
        ]}
        fieldDefaults={{ kind: "Contrato" }}
        extraAction={(row) => (
          <button title="Gerar para assinar" aria-label={`Gerar ${str(row.name)} para assinar`} className="btn-icon btn-icon-sm"
            onClick={() => setGenerating(row as Row)}>
            <PenLine size={15} />
          </button>
        )}
      />
      {generating && (
        <GenerateFromTemplate tpl={generating} onClose={() => setGenerating(null)}
          onDone={() => { setGenerating(null); setRefresh((r) => r + 1); }} />
      )}
    </div>
  );
}

function GenerateFromTemplate({ tpl, onClose, onDone }: { tpl: Row; onClose: () => void; onDone: () => void }) {
  const [signer, setSigner] = useState("");
  const [people, setPeople] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    Promise.all([fetchAll("clients"), fetchAll("professionals")])
      .then(([c, p]) => setPeople([...c, ...p])).catch(() => {});
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const unit = await currentUnit();
    const ok = await run(async () => {
      // Documento com o conteúdo do modelo (templateId amarra os dois) +
      // registro de assinatura pendente com o mesmo título.
      await apiSave("documents", {
        title: str(tpl.name), kind: str(tpl.kind) || "Contrato",
        content: str(tpl.content), status: "Ativo", templateId: tpl.id,
      });
      await apiSave("digitalSignatures", {
        documentTitle: str(tpl.name), signerName: signer.trim() || null,
        status: "Pendente", sourceBlock: "gestao-documentos", unitId: unit.id || null,
      });
    }, "Documento gerado na Gestão de Documentos, pronto para assinar.");
    setSaving(false);
    if (ok) onDone();
  }
  return (
    <Drawer title={`Gerar para assinar — ${str(tpl.name)}`} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="gerar-assinatura" disabled={saving} className="btn-primary flex-1"><Plus size={16} />{saving ? "Gerando..." : "Gerar documento"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="gerar-assinatura" onSubmit={save} className="space-y-4">
        <div className="bg-slate-50 border border-slate-200 rounded-card p-4 max-h-48 overflow-y-auto">
          <div className="text-sm leading-6 text-slate-700 whitespace-pre-wrap">{str(tpl.content) || "Modelo sem conteúdo — edite o modelo e preencha o texto antes de gerar."}</div>
        </div>
        <Field label="Assinante">
          <Pick label="Assinante" value={signer} onChange={setSigner} allowCustom
            options={rowOptions(people, "name", "phone")} placeholder="Buscar assinante..." />
        </Field>
      </form>
    </Drawer>
  );
}
