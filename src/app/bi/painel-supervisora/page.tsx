
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { todayBR } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default async function Supervisora() {
  await requireAuth("/bi/pages/login");
  let clients: { name: string; phone: string | null }[] = [];
  try { clients = await prisma.client.findMany({ take: 10 }); } catch { /* sem banco */ }
  return (<BiShell title={`PAINEL SUPERVISORA: ${todayBR()}`}>
    <div className="flex gap-2"><button className="btn-primary">Pacientes cadastrados no dia</button><button className="btn-ghost">Todos os pacientes</button><button className="btn-ghost">Venda de Produtos</button></div>
    {clients.length === 0 ? <p className="text-slate-500 mt-4">Processando... Nenhum paciente cadastrado no dia.</p> : (<table className="w-full text-sm mt-4 bg-white"><thead className="table-head"><tr><th>Paciente</th><th>Telefone</th></tr></thead><tbody>{clients.map((c) => (<tr key={c.name} className="border-b"><td className="px-3 py-2">{c.name}</td><td className="px-3 py-2">{c.phone}</td></tr>))}</tbody></table>)}
  </BiShell>);
}
