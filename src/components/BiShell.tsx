
import Link from "next/link";
import { BI_CATEGORIES, BI_SUBGROUPS } from "@/lib/modules";
import { currentPeriodBR } from "@/lib/utils";
export default function BiShell({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-blue-600 text-white px-4 py-3 flex flex-wrap gap-3 items-center justify-between"><span className="font-semibold">Oraldents | B.I</span><span className="text-sm">Todas Unidades - {currentPeriodBR()}</span><span className="text-sm">🧮 Caixa da CLÍNICA · ⚙ Menu Administrativo · 🔔 Você não tem notificações · 👤 Gestao (Bloquear / Sair)</span></header>
      <div className="flex">
        <aside className="w-64 bg-gray-800 text-white min-h-screen p-4 shrink-0 text-sm">
          <div className="text-xs uppercase opacity-60">Navegação Principal</div>
          <Link href="/bi/dashboard" className="block py-1">ÁRVORES PRINCIPAIS</Link>
          <Link href="/bi/painel-supervisora" className="block py-1">PAINEL SUPERVISORA</Link>
          <Link href="/bi/legado" className="block py-1">MAPA ESTRATÉGICO</Link>
          <Link href="/bi/campeonatos" className="block py-1">CAMPEONATOS</Link>
          <details open><summary className="cursor-pointer py-1">B.I ▾</summary><div className="pl-3">{BI_CATEGORIES.map((c) => (<Link key={c} href={`/bi/dashboard?categoria=${encodeURIComponent(c)}`} className="block py-0.5 text-xs opacity-90">{c}</Link>))}</div></details>
          <details><summary className="cursor-pointer py-1">GRÁFICOS ▾</summary></details>
          <details><summary className="cursor-pointer py-1">SUBGRUPOS ▾</summary><div className="pl-3">{BI_SUBGROUPS.map((c) => (<span key={c} className="block py-0.5 text-xs opacity-90">{c}</span>))}</div></details>
          <Link href="/bi/dashboard" className="block py-1">CONTROLE CLÍNICAS ▾ (Geral)</Link>
          <span className="block py-1">INDICADORES EM ACOMPANHAMENTO</span>
          <details><summary className="cursor-pointer py-1">PAINÉIS DE CONTROLE ▾</summary><div className="pl-3 text-xs"><span className="block">B.I Individualizado</span><span className="block">Nano Gestão</span><span className="block">B.I Gestores</span><span className="block">B.I Franchising</span></div></details>
          <details><summary className="cursor-pointer py-1">COMISSÃO ▾</summary><div className="pl-3 text-xs"><span className="block">Premiações</span><span className="block">Royalties e Pagamentos</span></div></details>
          <Link href="/bi/legado" className="block py-1">ANÁLISE ESTATÍSTICA</Link>
          <Link href="/bi/legado" className="block py-1">NOTIFICAÇÕES</Link>
          <details><summary className="cursor-pointer py-1">FINANCEIRO ▾ <span className="bg-green-600 text-[10px] px-1 rounded">Novo</span></summary><div className="pl-3 text-xs"><span className="block">CAIXA DA CLÍNICA</span><span className="block">ROYALTIES</span><span className="block">SMS/Email</span><span className="block">ALUGUEL DO SISTEMA</span><span className="block">AGENDAMENTOS</span><span className="block">NOTA PROMISSORIA</span><span className="block">NOTAS FISCAIS</span></div></details>
        </aside>
        <main className="flex-1 p-6"><h1 className="text-xl text-blue-600 mb-4">{title}</h1>{children}<footer className="text-xs text-slate-500 mt-8">Versão 1.3.0</footer></main>
      </div>
    </div>
  );
}
