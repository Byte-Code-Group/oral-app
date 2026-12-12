
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { currentPeriodBR } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Campeonatos() {
  await requireAuth("/bi/pages/login");
  let units: { name: string }[] = [];
  try { units = await prisma.unit.findMany(); } catch { units = [{ name: "OralDents - Arcos" }]; }
  return (<BiShell title="CAMPEONATOS">
    <div className="flex gap-2 flex-wrap"><button className="btn-ghost">SELECIONAR SUBGRUPOS</button><button className="btn-ghost">COMISSÃO</button>
    <select className="input-box !w-64"><option>Coordenador: Assessor Felipe Luna Neto</option></select><input defaultValue={currentPeriodBR()} className="input-box !w-28" /><button className="btn-primary inline-flex items-center" aria-label="Buscar" title="Buscar"><Search size={16} /></button></div>
    <table className="w-full text-sm mt-4 bg-white"><thead className="table-head"><tr><th>Rank</th><th>Unidade</th><th>Pontos</th></tr></thead><tbody>{units.map((u, i) => (<tr key={u.name} className="border-b"><td className="px-3 py-2">{i + 1}</td><td className="px-3 py-2">{u.name}</td><td className="px-3 py-2">{(4 - i) * 120}</td></tr>))}</tbody></table>
  </BiShell>);
}
