
"use client";
import { useState } from "react";
export default function WelcomeModal() {
  const [open, setOpen] = useState(true);
  const [widget, setWidget] = useState(true);
  if (!open && !widget) return null;
  return (<>
    {open && (<div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"><div className="bg-white rounded-lg p-8 max-w-md text-center"><h2 className="text-xl text-primary mb-2">Nós estamos muito felizes em tê-lo(a) aqui!</h2><p className="text-sm text-muted mb-4">Seja bem-vindo(a) ao ERP Oraldents. Explore os módulos, a agenda e o financeiro.</p><button className="btn-primary" onClick={() => setOpen(false)}>Venha iniciar essa jornada!</button></div></div>)}
    {widget && (<div className="fixed bottom-4 right-4 bg-white border rounded-lg shadow p-3 text-sm z-40 flex items-center gap-3"><span>Seja bem-vindo! contato@codefy.com</span><a href="https://www.facebook.com/codefysaas" target="_blank" rel="noreferrer" className="text-primary">f</a><a href="https://www.instagram.com/codefysaas/" target="_blank" rel="noreferrer" className="text-primary">◎</a><button onClick={() => setWidget(false)} aria-label="Fechar">X</button></div>)}
  </>);
}
