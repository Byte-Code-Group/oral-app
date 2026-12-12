"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, Building2, LogOut, User } from "lucide-react";
import { currentPeriodBR } from "@/lib/utils";

const MENU: { group: string; items: { label: string; href: string }[] }[] = [
  { group: "Dashboard", items: [{ label: "Todas unidades", href: "/nps/dashboard/todas" }, { label: "Unidade selecionada", href: "/nps/dashboard" }] },
  { group: "CRC", items: [{ label: "Responder Pesquisa", href: "/nps/callcenter/responder" }] },
  { group: "Relatórios", items: [{ label: "Relatório de notas", href: "/nps/relatorios/notas" }, { label: "Relatório de disparos", href: "/nps/relatorios/disparos" }, { label: "Relatório de ligações", href: "/nps/relatorios/ligacoes" }, { label: "Participantes por unidade", href: "/nps/relatorios/participantes-unidade" }, { label: "Tx. de retorno mensal", href: "/nps/relatorios/retorno-mensal" }] },
  { group: "Rankings", items: [{ label: "Ranking das unidades", href: "/nps/relatorios/ranking" }, { label: "Ranking dos prestadores", href: "/nps/relatorios/ranking-prestadores" }] },
];

/** Casca do módulo NPS no mesmo padrão visual do ERP: azul com branco,
 *  navegação à esquerda (rola na horizontal no celular). */
export default function NpsShell({ children, title }: { children: React.ReactNode; title: string }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-bgsoft">
      <header className="bg-gradient-to-r from-blue-800 via-blue-600 to-sky-500 text-white px-4 sm:px-6 py-3 flex flex-wrap gap-3 items-center justify-between">
        <span className="font-semibold">Módulo NPS</span>
        <span className="text-sm flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5"><Bell size={15} />Nenhuma nova notificação</span>
          <span className="inline-flex items-center gap-1.5"><User size={15} />Gestao</span>
          <Link href="/nps/unidade" className="inline-flex items-center gap-1.5 hover:underline"><Building2 size={15} />Trocar Unidade</Link>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="inline-flex items-center gap-1.5 hover:underline"><LogOut size={15} />Sair</button>
          </form>
        </span>
      </header>
      <div className="flex flex-col lg:flex-row">
        <aside className="lg:w-64 lg:min-h-screen bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 p-4 shrink-0">
          <div className="font-bold text-slate-900">Oraldents</div>
          <div className="text-sm text-slate-500 mt-0.5">{currentPeriodBR()}</div>
          <Link href="/oraldents" className="mt-3 inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
            <ArrowLeft size={15} />Voltar ao ERP
          </Link>
          <nav className="mt-4 flex lg:block gap-4 overflow-x-auto pb-1 lg:pb-0">
            {MENU.map((g) => (
              <div key={g.group} className="lg:mt-4 shrink-0">
                <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{g.group}</div>
                {g.items.map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    className={`block text-sm py-1.5 px-2 -mx-2 rounded-lg whitespace-nowrap ${pathname === i.href ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-50 hover:text-blue-600"}`}
                  >
                    {i.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </aside>
        <main className="flex-1 min-w-0 p-4 sm:p-6">
          <h1 className="text-xl font-semibold text-slate-900 mb-4">{title}</h1>
          {children}
          <footer className="text-xs text-slate-500 mt-8">Oraldents · NPS Net Promoter Score · Versão 0.0.15</footer>
        </main>
      </div>
    </div>
  );
}
