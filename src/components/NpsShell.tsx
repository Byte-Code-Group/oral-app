
import Link from "next/link";
const MENU: { group: string; items: { label: string; href: string }[] }[] = [
  { group: "Dashboard", items: [{ label: "Todas unidades", href: "/nps/dashboard/todas" }, { label: "Unidade selecionada", href: "/nps/dashboard" }] },
  { group: "CRC", items: [{ label: "Responder Pesquisa", href: "/nps/callcenter/responder" }] },
  { group: "Relatórios", items: [{ label: "Relatório de notas", href: "/nps/relatorios/notas" }, { label: "Relatório de disparos", href: "/nps/relatorios/disparos" }, { label: "Relatório de ligações", href: "/nps/relatorios/ligacoes" }, { label: "Participantes por unidade", href: "/nps/relatorios/participantes-unidade" }, { label: "Tx. de retorno mensal", href: "/nps/relatorios/retorno-mensal" }] },
  { group: "Rankings", items: [{ label: "Ranking das unidades", href: "/nps/relatorios/ranking" }, { label: "Ranking dos prestadores", href: "/nps/relatorios/ranking-prestadores" }] },
];
export default function NpsShell({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-blue-600 text-white px-4 py-3 flex justify-between items-center"><span className="font-semibold">Módulo NPS</span><span className="text-sm">🔔 Notificações: Nenhuma nova notificação · 👤 Gestao · <a href="/nps/unidade">Trocar Unidade</a> · <a href="/nps/login">Fazer Logout</a></span></header>
      <div className="flex">
        <aside className="w-60 bg-gray-800 text-white min-h-screen p-4 shrink-0"><div className="font-bold">OralDents</div><div className="text-sm opacity-80 mt-1">Arcos [trocar] · 📅 Dezembro / 2026</div>
          {MENU.map((g) => (<div key={g.group} className="mt-4"><div className="text-xs uppercase opacity-60">{g.group}</div>{g.items.map((i) => (<Link key={i.href} href={i.href} className="block text-sm py-1 hover:text-blue-300">{i.label}</Link>))}</div>))}
        </aside>
        <main className="flex-1 p-6"><h1 className="text-xl text-blue-600 mb-4">{title}</h1>{children}<footer className="text-xs text-slate-500 mt-8">Oraldents - NPS Net Promoter Score. Versão 0.0.15</footer></main>
      </div>
    </div>
  );
}
