"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { HelpCircle } from "lucide-react";
import AppNav from "./AppNav";
import Topbar, { type TopbarUnit } from "./Topbar";

/** Shell do app: navegação lateral sempre visível no desktop
 *  + topbar + conteúdo com animação suave de entrada a cada
 *  navegação. Em telas <1024px a nav vira gaveta com backdrop;
 *  no desktop o hamburger recolhe a nav para uma faixa de ícones. */
export default function AppShell({ children, userName, units, currentUnitId, favSlugs }: { children: React.ReactNode; userName: string; units: TopbarUnit[]; currentUnitId: string | null; favSlugs: string[] }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  function onMenu() {
    if (typeof window !== "undefined" && window.innerWidth < 1024) setMobileOpen((v) => !v);
    else setCollapsed((v) => !v);
  }

  return (
    <div className="flex min-h-screen bg-[#F3F6FB]">
      <AppNav favSlugs={favSlugs} collapsed={collapsed} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      {mobileOpen && <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-30 lg:hidden animate-fade-in" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar userName={userName} units={units} currentUnitId={currentUnitId} onMenu={onMenu} />
        <main key={pathname} className="flex-1 min-w-0 animate-fade-up">
          <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
      <a
        href="https://centraldofranqueado.com.br/"
        target="_blank"
        rel="noreferrer"
        aria-label="Ajuda — Central de Atendimento"
        title="Ajuda — Central de Atendimento"
        className="fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-[0_8px_20px_rgba(37,99,235,0.4)] hover:bg-blue-700 hover:-translate-y-0.5 transition-all"
      >
        <HelpCircle size={22} />
      </a>
    </div>
  );
}
