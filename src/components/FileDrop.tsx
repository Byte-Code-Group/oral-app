"use client";
import { useRef, useState } from "react";
import { FileText, Image as ImageIcon, RefreshCw, Trash2, UploadCloud } from "lucide-react";

function fmtSize(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

/**
 * Área de envio de arquivo do padrão do app: arrastar e soltar ou
 * clicar para escolher, com prévia do arquivo selecionado (miniatura
 * para imagem) e ações de trocar/remover. Substitui o input de arquivo
 * nativo do navegador.
 */
export default function FileDrop({
  accept, fileName, fileData, maxLabel, hint, onFile, onRemove,
}: {
  accept: string;
  fileName?: string;
  /** data URL do arquivo já guardado, para miniatura. */
  fileData?: string;
  maxLabel: string;
  hint?: string;
  onFile: (file: File | undefined) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState(0);
  const isImage = (fileData ?? "").startsWith("data:image");
  const hasFile = !!fileName;

  function pick(file: File | undefined) {
    if (file) setSize(file.size);
    onFile(file);
  }

  return (
    <div>
      <span className="field-label">Arquivo</span>
      <input
        ref={inputRef} type="file" accept={accept} className="hidden"
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }}
      />
      {!hasFile ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
          className={`mt-1.5 w-full rounded-card border-2 border-dashed px-5 py-7 text-center transition-all ${
            dragging
              ? "border-[var(--brand)] bg-[var(--brand-soft)] scale-[1.01]"
              : "border-slate-300 bg-slate-50/60 hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]/50"
          }`}
        >
          <span className="icon-tile w-12 h-12 mx-auto">
            <UploadCloud size={24} />
          </span>
          <span className="block mt-3 font-medium text-slate-800">
            {dragging ? "Solte o arquivo aqui" : "Arraste o arquivo aqui ou clique para escolher"}
          </span>
          <span className="mt-2 flex items-center justify-center gap-1.5">
            {["PDF", "JPG", "PNG"].map((f) => (
              <span key={f} className="pill bg-white border border-[var(--line)] text-slate-500">{f}</span>
            ))}
            <span className="text-xs text-slate-400 ml-1">até {maxLabel}</span>
          </span>
        </button>
      ) : (
        <div className="mt-1.5 flex items-center gap-3 rounded-card border border-[var(--line)] bg-white px-4 py-3">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fileData} alt="" className="w-12 h-12 rounded-[10px] object-cover border border-[var(--line)] shrink-0" />
          ) : (
            <span className="icon-tile w-12 h-12 shrink-0">
              {/\.pdf$/i.test(fileName ?? "") ? <FileText size={22} /> : <ImageIcon size={22} />}
            </span>
          )}
          <span className="min-w-0 flex-1 text-left">
            <span className="block font-medium text-slate-800 truncate">{fileName}</span>
            <span className="block text-xs text-slate-500">
              {size ? `${fmtSize(size)} · ` : ""}{fileData ? "pronto para guardar no registro do cliente" : "sem conteúdo guardado"}
            </span>
          </span>
          <button type="button" className="btn-ghost shrink-0" onClick={() => inputRef.current?.click()}>
            <RefreshCw size={15} />Trocar
          </button>
          <button type="button" title="Remover arquivo" aria-label="Remover arquivo"
            className="btn-icon btn-icon-danger shrink-0"
            onClick={() => { setSize(0); onRemove(); }}>
            <Trash2 size={16} />
          </button>
        </div>
      )}
      {hint && <p className="text-xs text-slate-500 mt-2">{hint}</p>}
    </div>
  );
}
