"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import AppNav from "./AppNav";
import Topbar, { type TopbarUnit } from "./Topbar";
import Tutorial from "./Tutorial";

/** Shell do app: navegação lateral sempre visível no desktop
 *  + topbar + conteúdo com animação suave de entrada a cada
 *  navegação. Em telas <1024px a nav vira gaveta com backdrop;
 *  no desktop o hamburger recolhe a nav para uma faixa de ícones. */
export default function AppShell({ children, userName, units, currentUnitId, favSlugs, allowedSlugs }: { children: React.ReactNode; userName: string; units: TopbarUnit[]; currentUnitId: string | null; favSlugs: string[]; allowedSlugs?: string[] | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  function onMenu() {
    if (typeof window !== "undefined" && window.innerWidth < 1024) setMobileOpen((v) => !v);
    else setCollapsed((v) => !v);
  }

  return (
    <div className="flex min-h-screen bg-bgsoft">
      <AppNav favSlugs={favSlugs} allowedSlugs={allowedSlugs} collapsed={collapsed} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      {mobileOpen && <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-30 lg:hidden animate-fade-in" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar userName={userName} units={units} currentUnitId={currentUnitId} onMenu={onMenu} />
        <main key={pathname} className="flex-1 min-w-0 animate-fade-up">
          <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
      <Tutorial />
    </div>
  );
}
