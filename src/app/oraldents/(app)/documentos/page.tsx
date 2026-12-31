"use client";
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import CrudTable from "@/components/CrudTable";
import Drawer from "@/components/Drawer";
import { fmtDate } from "@/lib/utils";
import { printSheet } from "@/lib/print";

const BLOCKS = ["Atestados", "Receitas", "Imprime Documentos", "Anexar Documentos", "Contratos"];
const DOC_COLS = [{ key: "title", label: "Título" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }];
const DOC_FIELDS = [{ key: "title", label: "Título" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }, { key: "fileName", label: "Arquivo" }, { key: "status", label: "Status" }];

const KIND_BY_BLOCK: Record<string, string> = {
  "Atestados": "Atestado",
  "Receitas": "Receita",
  "Contratos": "Contrato",
  "Anexar Documentos": "Anexo",
};

type Doc = { title?: string; kind?: string; content?: string; fileName?: string; createdAt?: string };

/** Folha do documento pronta para imprimir: cabeçalho da clínica, título,
 *  conteúdo e linha de assinatura. Só esta área vai para o papel. */
function DocumentoParaImprimir({ doc, unitName, onClose }: { doc: Doc; unitName: string; onClose: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  return (
    <Drawer
      title={doc.title || "Documento"}
      subtitle={`${doc.kind || "Documento"}${doc.createdAt ? ` · ${fmtDate(doc.createdAt)}` : ""}`}
      onClose={onClose}
      size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={() => printSheet(sheetRef.current, doc.title || "Documento")} className="btn-primary flex-1"><Printer size={16} />Imprimir</button>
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
        {doc.content ? (
          <div className="mt-5 text-[15px] leading-7 text-slate-800 whitespace-pre-wrap">{doc.content}</div>
        ) : (
          <p className="mt-5 text-sm text-slate-500">
            Este documento ainda não tem conteúdo cadastrado{doc.fileName ? ` (arquivo: ${doc.fileName})` : ""}.
            Edite o registro e preencha o campo Conteúdo para imprimir o texto completo.
          </p>
        )}
        <footer className="mt-16">
          <div className="assinatura w-72 border-t border-slate-400 pt-2 text-sm text-slate-600">
            Assinatura do responsável
          </div>
          <p className="print-meta mt-8 text-xs text-slate-400">
            {unitName ? `${unitName} · ` : ""}Impresso em {new Date().toLocaleString("pt-BR")}
          </p>
        </footer>
      </div>
    </Drawer>
  );
}

function DocumentosPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const kind = active ? KIND_BY_BLOCK[active] : undefined;
  const [printing, setPrinting] = useState<Doc | null>(null);
  const [unitName, setUnitName] = useState("");
  useEffect(() => {
    fetch("/api/auth/unit").then((r) => r.json()).then((j) => setUnitName(j.name || "")).catch(() => {});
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
          <CrudTable
            model="documents"
            columns={DOC_COLS}
            createLabel={active === "Atestados" ? "Novo Atestado" : active === "Receitas" ? "Nova Receita" : active === "Contratos" ? "Novo Contrato" : "Novo Documento"}
            fields={DOC_FIELDS}
            kindFilter={kind}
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
      {printing && <DocumentoParaImprimir doc={printing} unitName={unitName} onClose={() => setPrinting(null)} />}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function DocumentosPageWrapper() {
  return (
    <Suspense>
      <DocumentosPage />
    </Suspense>
  );
}
