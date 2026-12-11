"use client";
import { ArrowLeft } from "lucide-react";

/** Conteúdo de um bloco dentro da própria página (nunca em janela):
 *  cartão com botão voltar e título, seguido do conteúdo. */
export default function InlineBlock({ title, onBack, children, action }: {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="card p-5 sm:p-6 animate-fade-up">
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <button className="btn-icon border border-slate-200 bg-white shrink-0" onClick={onBack} aria-label="Voltar aos blocos" title="Voltar">
            <ArrowLeft size={17} />
          </button>
          <h2 className="text-lg text-slate-900 font-semibold truncate">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
