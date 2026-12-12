"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, LogOut, User } from "lucide-react";
import { BI_CATEGORIES, BI_SUBGROUPS } from "@/lib/modules";
import { currentPeriodBR } from "@/lib/utils";

/** Casca do módulo BI no mesmo padrão visual do ERP: azul com branco,
 *  navegação à esquerda (rola na horizontal no celular). Itens do menu
 *  sem tela própria aparecem como texto, não como link falso. */
export default function BiShell({ children, title }: { children: React.ReactNode; title: string }) {
  const pathname = usePathname();
  const item = (href: string) =>
    `block text-sm py-1.5 px-2 -mx-2 rounded-lg whitespace-nowrap ${pathname === href ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 hover:bg-slate-50 hover:text-blue-600"}`;
  const group = "text-[11px] uppercase tracking-wide text-slate-400 font-semibold mt-4";
  const plain = "block text-sm py-1 text-slate-400";
  return (
    <div className="min-h-screen bg-bgsoft">
      <header className="bg-gradient-to-r from-blue-800 via-blue-600 to-sky-500 text-white px-4 sm:px-6 py-3 flex flex-wrap gap-3 items-center justify-between">
        <span className="font-semibold">Oraldents · B.I</span>
        <span className="text-sm">Todas Unidades · {currentPeriodBR()}</span>
        <span className="text-sm flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5"><Bell size={15} />Você não tem notificações</span>
          <span className="inline-flex items-center gap-1.5"><User size={15} />Gestao</span>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="inline-flex items-center gap-1.5 hover:underline"><LogOut size={15} />Sair</button>
          </form>
        </span>
      </header>
      <div className="flex flex-col lg:flex-row">
        <aside className="lg:w-64 lg:min-h-screen bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 p-4 shrink-0">
          <Link href="/oraldents" className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
            <ArrowLeft size={15} />Voltar ao ERP
          </Link>
          <nav className="mt-2 flex lg:block gap-4 overflow-x-auto pb-1 lg:pb-0">
            <div className="shrink-0">
              <div className={group}>Navegação Principal</div>
              <Link href="/bi/dashboard" className={item("/bi/dashboard")}>Árvores principais</Link>
              <Link href="/bi/painel-supervisora" className={item("/bi/painel-supervisora")}>Painel supervisora</Link>
              <Link href="/bi/legado" className={item("/bi/legado")}>Mapa estratégico</Link>
              <Link href="/bi/campeonatos" className={item("/bi/campeonatos")}>Campeonatos</Link>
              <Link href="/bi/legado" className={item("/bi/legado")}>Análise estatística</Link>
              <Link href="/bi/legado" className={item("/bi/legado")}>Notificações</Link>
            </div>
            <div className="shrink-0">
              <div className={group}>B.I</div>
              {BI_CATEGORIES.map((c) => (
                <Link key={c} href={`/bi/dashboard?categoria=${encodeURIComponent(c)}`} className={item("/bi/dashboard")}>{c}</Link>
              ))}
            </div>
            <div className="shrink-0">
              <div className={group}>Subgrupos</div>
              {BI_SUBGROUPS.map((c) => <span key={c} className={plain}>{c}</span>)}
            </div>
            <div className="shrink-0">
              <div className={group}>Painéis de controle</div>
              <span className={plain}>B.I Individualizado</span>
              <span className={plain}>Nano Gestão</span>
              <span className={plain}>B.I Gestores</span>
              <span className={plain}>B.I Franchising</span>
              <div className={group}>Comissão</div>
              <span className={plain}>Premiações</span>
              <span className={plain}>Royalties e Pagamentos</span>
              <div className={group}>Financeiro</div>
              <span className={plain}>Caixa da Clínica</span>
              <span className={plain}>Royalties</span>
              <span className={plain}>SMS/E-mail</span>
              <span className={plain}>Aluguel do sistema</span>
              <span className={plain}>Agendamentos</span>
              <span className={plain}>Nota promissória</span>
              <span className={plain}>Notas fiscais</span>
            </div>
          </nav>
        </aside>
        <main className="flex-1 min-w-0 p-4 sm:p-6">
          <h1 className="text-xl font-semibold text-slate-900 mb-4">{title}</h1>
          {children}
          <footer className="text-xs text-slate-500 mt-8">Oraldents · B.I · Versão 1.3.0</footer>
        </main>
      </div>
    </div>
  );
}
