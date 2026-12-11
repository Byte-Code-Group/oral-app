"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

/** Overlay de tela legada: painel branco grande sobre a página esmaecida,
 *  botão "X" no topo direito. */
export default function LegacyOverlay({ title, onClose, children, wide = false }: {
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-start justify-center p-4 overflow-auto animate-fade-in" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={`bg-white rounded-2xl w-full ${wide ? "max-w-[1240px]" : "max-w-6xl"} my-6 p-5 sm:p-6 relative shadow-pop animate-pop-in`}>
        <div className="flex items-start justify-between gap-4">
          {title ? <h2 className="text-xl text-slate-900 font-semibold">{title}</h2> : <span />}
          <button onClick={onClose} title="Fechar" className="btn-icon shrink-0" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        {loading ? (
          <p className="text-center text-slate-500 py-16">Carregando...</p>
        ) : (
          <div className="mt-4">{children}</div>
        )}
      </div>
    </div>
  );
}
