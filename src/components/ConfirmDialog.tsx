"use client";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

/** Confirmação no padrão do app (substitui o confirm() do navegador). */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Excluir",
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[60] animate-fade-in" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onCancel} aria-hidden="true" />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-pop w-full max-w-sm p-6 animate-pop-in">
          <div className="flex items-start gap-3">
            <span className="icon-tile !bg-red-50 !text-red-600 shrink-0" aria-hidden="true">
              <AlertTriangle size={18} />
            </span>
            <div className="min-w-0">
              <h2 className="text-slate-900 font-semibold leading-tight">{title}</h2>
              <p className="text-sm text-slate-500 mt-1">{message}</p>
            </div>
          </div>
          <div className="flex gap-2 mt-5">
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className="flex-1 h-10 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              {busy ? "Excluindo..." : confirmLabel}
            </button>
            <button type="button" onClick={onCancel} disabled={busy} className="btn-ghost flex-1">
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
