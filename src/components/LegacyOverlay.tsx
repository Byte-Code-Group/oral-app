"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

/** Overlay de tela legada: painel branco grande sobre a página esmaecida,
 *  botão "X" no topo direito e rodapé "4096kb | Xs". */
export default function LegacyOverlay({ title, onClose, children, seconds = "5.0s", wide = false }: {
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  seconds?: string;
  wide?: boolean;
}) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center p-4 overflow-auto">
      <div className={`bg-white rounded-xl w-full ${wide ? "max-w-[1240px]" : "max-w-6xl"} my-6 p-6 relative shadow-2xl`}>
        <div className="flex items-start justify-between gap-4">
          {title ? <h2 className="text-xl text-slate-900 font-semibold">{title}</h2> : <span />}
          <button onClick={onClose} title="Fechar" className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 shrink-0" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        {loading ? (
          <p className="text-center text-slate-500 py-16">Carregando...</p>
        ) : (
          <div className="mt-4">{children}</div>
        )}
        <div className="text-right text-xs text-slate-500 mt-6">4096kb | {seconds}</div>
      </div>
    </div>
  );
}
