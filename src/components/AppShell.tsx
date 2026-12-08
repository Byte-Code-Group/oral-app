"use client";
import { useState } from "react";
import AppNav from "./AppNav";
import Topbar, { type TopbarUnit } from "./Topbar";

/** Shell do app: navegação lateral + topbar + conteúdo. Em telas <1024px a
 *  nav vira overlay com backdrop; no desktop o hamburger recolhe a nav
 *  para uma faixa só de ícones. */
export default function AppShell({ children, userName, units, currentUnitId, favSlugs }: { children: React.ReactNode; userName: string; units: TopbarUnit[]; currentUnitId: string | null; favSlugs: string[] }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  function onMenu() {
    if (typeof window !== "undefined" && window.innerWidth < 1024) setMobileOpen((v) => !v);
    else setCollapsed((v) => !v);
  }

  return (
    <div className="flex min-h-screen bg-[#F4F7FC]">
      <AppNav favSlugs={favSlugs} collapsed={collapsed} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      {mobileOpen && <div className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar userName={userName} units={units} currentUnitId={currentUnitId} onMenu={onMenu} />
        <main className="flex-1 p-4 sm:p-6 md:p-8 min-w-0">{children}</main>
      </div>
      <a
        href="https://centraldofranqueado.com.br/"
        target="_blank"
        rel="noreferrer"
        aria-label="Ajuda — Central de Atendimento"
        title="Ajuda — Central de Atendimento"
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center text-2xl font-bold shadow-xl hover:bg-blue-700"
      >
        ?
      </a>
    </div>
  );
}
