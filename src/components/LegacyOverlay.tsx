"use client";
import { useEffect, useState } from "react";

/** Overlay de tela legada: painel branco grande sobre a página esmaecida,
 *  "✕ Fechar" no topo direito e rodapé "4096kb | Xs". */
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
      <div className={`bg-white rounded-lg w-full ${wide ? "max-w-[1240px]" : "max-w-6xl"} my-6 p-6 relative`}>
        <div className="flex items-start justify-between gap-4">
          {title ? <h2 className="text-xl text-navy font-semibold">{title}</h2> : <span />}
          <button onClick={onClose} className="text-sm shrink-0" aria-label="Fechar">
            <span className="text-gray-800 text-lg leading-none">✕</span> <span className="text-red-600">Fechar</span>
          </button>
        </div>
        {loading ? (
          <p className="text-center text-muted py-16">Carregando...</p>
        ) : (
          <div className="mt-4">{children}</div>
        )}
        <div className="text-right text-xs text-muted mt-6">4096kb | {seconds}</div>
      </div>
    </div>
  );
}
