"use client";
import { useEffect } from "react";
import { X } from "lucide-react";

/** Painel lateral direito: é aqui que vivem criar/editar e detalhes.
 *  Desliza da direita, com backdrop suave; fechar com X, Escape ou
 *  clicando fora. Nada de janela central. */
export default function Drawer({ title, subtitle, onClose, children, footer, wide = false, size }: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
  size?: "md" | "wide" | "xwide";
}) {
  const width = size === "xwide" ? "sm:max-w-4xl" : size === "wide" || wide ? "sm:max-w-2xl" : "sm:max-w-md";
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 animate-fade-in" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <aside className={`absolute right-0 top-0 bottom-0 w-full ${width} bg-white shadow-pop flex flex-col animate-slide-in-right`}>
        <header className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h2 className="section-title truncate">{title}</h2>
            {subtitle && <p className="text-small text-slate-500 mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Fechar" title="Fechar" className="btn-icon shrink-0">
            <X size={20} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 [&_.btn-primary]:h-[var(--h-control)] [&_.btn-ghost]:h-[var(--h-control)]">{children}</div>
        {footer && <footer className="px-5 sm:px-6 py-4 border-t border-slate-100 shrink-0 bg-white [&_button]:h-[var(--h-control)]">{footer}</footer>}
      </aside>
    </div>
  );
}
