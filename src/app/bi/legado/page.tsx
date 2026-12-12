
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { currentPeriodBR } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Legado() {
  await requireAuth("/bi/pages/login");
  return (<BiShell title={`B.I - Mapa Estratégico ( - ${currentPeriodBR().split("/").reverse().join("-")}) Painel de Controle`}>
    <div className="bg-blue-600 text-white p-3 rounded">Oraldents | B.I — App legado (AdminLTE, cabeçalho azul) · Oraldents Dashboard · Versão 1.0</div>
    <h2 className="text-lg mt-4">{currentPeriodBR().split("/").reverse().join("-")} Árvores Principais</h2>
    <div className="flex gap-3 mt-2"><span className="bg-green-500 text-white px-4 py-2 rounded">0,00 % Valor atual</span><span className="bg-gray-700 text-white px-4 py-2 rounded">1ª Mês</span></div>
    <div className="card p-4 mt-3">% Ac. Ponto Equi./Efet. — abas Rank Mensal / Mensal</div>
    <h2 className="text-lg mt-6">Análise Estatística</h2>
    <div className="flex gap-2 flex-wrap"><select className="input-box !w-40"><option>1 mês</option><option>12 meses</option><option>24 meses</option><option>84 meses</option></select><button className="btn-ghost">Exportar</button><button className="btn-ghost">Configurar Análise</button></div>
    <h2 className="text-lg mt-6">Notificações ( - {currentPeriodBR().split("/").reverse().join("-")})</h2>
    <div className="card p-4"><p className="font-semibold">Opções de Períodos</p><div className="flex gap-2 flex-wrap mt-2"><select className="input-box !w-48"><option>OralDents - Arcos</option></select><select className="input-box !w-32"><option>Janeiro</option><option>Dezembro</option></select><select className="input-box !w-32"><option>10 Dias</option><option>20 Dias</option><option>30 Dias</option></select><button className="btn-primary">Filtrar</button></div><p className="text-slate-500 text-sm mt-2">Nenhuma mensagem mostrada.</p></div>
  </BiShell>);
}
