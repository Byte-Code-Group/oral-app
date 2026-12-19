"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, User } from "lucide-react";
import { BI_CATEGORIES, BI_SUBGROUPS } from "@/lib/modules";
import { currentPeriodBR } from "@/lib/utils";
import ModuleShell from "./ModuleShell";

/** Casca do módulo BI no mesmo padrão visual do ERP: azul com branco,
 *  navegação à esquerda (rola na horizontal no celular). Itens do menu
 *  sem tela própria aparecem como texto, não como link falso. */
export default function BiShell({ children, title, activeCategory, scopeLabel }: { children: React.ReactNode; title: string; activeCategory?: string; scopeLabel?: string }) {
  const pathname = usePathname();
  const item = (href: string) =>
    `side-nav-item ${pathname === href ? "active" : ""}`;
  return (
    <ModuleShell
      headerTitle="Oraldents · B.I"
      headerCenter={<span className="text-sm text-blue-100">{scopeLabel ?? `Todas Unidades · ${currentPeriodBR()}`}</span>}
      headerRight={
        <span className="text-sm flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5"><Bell size={15} aria-hidden="true" />Você não tem notificações</span>
          <span className="inline-flex items-center gap-1.5"><User size={15} aria-hidden="true" />Gestao</span>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="inline-flex items-center gap-1.5 hover:underline"><LogOut size={15} aria-hidden="true" />Sair</button>
          </form>
        </span>
      }
      title={title}
      footer="Oraldents · B.I · Versão 1.3.0"
      nav={
        <>
          <div className="shrink-0">
            <div className="side-nav-group">Navegação Principal</div>
            <Link href="/bi/dashboard" className={item("/bi/dashboard")}>Árvores principais</Link>
            <Link href="/bi/painel-supervisora" className={item("/bi/painel-supervisora")}>Painel supervisora</Link>
            <Link href="/bi/legado" className={item("/bi/legado")}>Mapa estratégico</Link>
            <Link href="/bi/campeonatos" className={item("/bi/campeonatos")}>Campeonatos</Link>
            <Link href="/bi/legado" className={item("/bi/legado")}>Análise estatística</Link>
            <Link href="/bi/legado" className={item("/bi/legado")}>Notificações</Link>
          </div>
          <div className="shrink-0">
            <div className="side-nav-group">B.I</div>
            {BI_CATEGORIES.map((c) => (
              <Link key={c} href={`/bi/dashboard?categoria=${encodeURIComponent(c)}`} className={`side-nav-item ${activeCategory === c ? "active" : ""}`} aria-current={activeCategory === c ? "page" : undefined}>{c}</Link>
            ))}
          </div>
          <div className="shrink-0">
            <div className="side-nav-group">Subgrupos</div>
            {BI_SUBGROUPS.map((c) => <span key={c} className="side-nav-plain">{c}</span>)}
          </div>
          <div className="shrink-0">
            <div className="side-nav-group">Painéis de controle</div>
            <span className="side-nav-plain">B.I Individualizado</span>
            <span className="side-nav-plain">Nano Gestão</span>
            <span className="side-nav-plain">B.I Gestores</span>
            <span className="side-nav-plain">B.I Franchising</span>
            <div className="side-nav-group">Comissão</div>
            <span className="side-nav-plain">Premiações</span>
            <span className="side-nav-plain">Royalties e Pagamentos</span>
            <div className="side-nav-group">Financeiro</div>
            <span className="side-nav-plain">Caixa da Clínica</span>
            <span className="side-nav-plain">Royalties</span>
            <span className="side-nav-plain">SMS/E-mail</span>
            <span className="side-nav-plain">Aluguel do sistema</span>
            <span className="side-nav-plain">Agendamentos</span>
            <span className="side-nav-plain">Nota promissória</span>
            <span className="side-nav-plain">Notas fiscais</span>
          </div>
        </>
      }
    >
      {children}
    </ModuleShell>
  );
}
