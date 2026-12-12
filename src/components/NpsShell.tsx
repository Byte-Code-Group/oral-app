"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Building2, LogOut, User } from "lucide-react";
import { currentPeriodBR } from "@/lib/utils";
import ModuleShell from "./ModuleShell";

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
    <ModuleShell
      headerTitle="Módulo NPS"
      headerRight={
        <span className="text-sm flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5"><Bell size={15} aria-hidden="true" />Nenhuma nova notificação</span>
          <span className="inline-flex items-center gap-1.5"><User size={15} aria-hidden="true" />Gestao</span>
          <Link href="/nps/unidade" className="inline-flex items-center gap-1.5 hover:underline"><Building2 size={15} aria-hidden="true" />Trocar Unidade</Link>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="inline-flex items-center gap-1.5 hover:underline"><LogOut size={15} aria-hidden="true" />Sair</button>
          </form>
        </span>
      }
      asideTop={
        <div className="mb-3">
          <div className="font-semibold text-slate-900">Oraldents</div>
          <div className="text-sm text-slate-500 mt-0.5">{currentPeriodBR()}</div>
        </div>
      }
      title={title}
      footer="Oraldents · NPS Net Promoter Score · Versão 0.0.15"
      nav={
        <>
          {MENU.map((g) => (
            <div key={g.group} className="shrink-0">
              <div className="side-nav-group">{g.group}</div>
              {g.items.map((i) => (
                <Link key={i.href} href={i.href} className={`side-nav-item ${pathname === i.href ? "active" : ""}`}>
                  {i.label}
                </Link>
              ))}
            </div>
          ))}
        </>
      }
    >
      {children}
    </ModuleShell>
  );
}
