"use client";
import { useEffect, useState } from "react";

const SEEN_KEY = "oral-welcome-seen";

/** Modal de boas-vindas: aparece no máximo UMA VEZ por sessão do navegador
 *  e nunca bloqueia a navegação (pode ser fechado a qualquer momento).
 *  No celular não aparece: a tela é pequena e o modal cobriria a navegação. */
export default function WelcomeModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.innerWidth < 1024) return;
      if (!sessionStorage.getItem(SEEN_KEY)) {
        sessionStorage.setItem(SEEN_KEY, "1");
        setOpen(true);
      }
    } catch { /* sem sessionStorage: não mostra */ }
  }, []);

  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setOpen(false)}>
      <div className="bg-white rounded-lg p-8 max-w-md text-center" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl text-blue-600 mb-2">Nós estamos muito felizes em tê-lo(a) aqui!</h2>
        <p className="text-sm text-slate-500 mb-4">Seja bem-vindo(a) ao ERP Oraldents. Explore os módulos, a agenda e o financeiro.</p>
        <button className="btn-primary" onClick={() => setOpen(false)}>Venha iniciar essa jornada!</button>
      </div>
    </div>
  );
}
