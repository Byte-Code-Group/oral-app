import Link from "next/link";
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { prisma } from "@/lib/prisma";
import { fmtDate, todayBR } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Painel supervisora: pacientes cadastrados hoje (ou todos, pelo filtro). */
export default async function Supervisora({ searchParams }: { searchParams: Promise<{ todos?: string }> }) {
  await requireAuth("/bi/pages/login");
  const sp = await searchParams;
  const showAll = sp.todos === "1";
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  let clients: { name: string; phone: string | null; createdAt: Date }[] = [];
  let loadError = false;
  try {
    clients = await prisma.client.findMany({
      where: showAll ? {} : { createdAt: { gte: start } },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { name: true, phone: true, createdAt: true },
    });
  } catch (e) {
    console.error("bi painel supervisora: falha ao carregar", e);
    loadError = true;
  }

  return (
    <BiShell title={`Painel supervisora · ${todayBR()}`}>
      {loadError && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-4">Não foi possível carregar os pacientes. Recarregue a página para tentar novamente.</p>}
      <div className="flex gap-2 flex-wrap">
        <Link href="/bi/painel-supervisora" className={showAll ? "btn-ghost text-sm" : "btn-primary text-sm"}>Pacientes cadastrados no dia</Link>
        <Link href="/bi/painel-supervisora?todos=1" className={showAll ? "btn-primary text-sm" : "btn-ghost text-sm"}>Todos os pacientes</Link>
      </div>
      {clients.length === 0 ? (
        <p className="text-slate-500 mt-4">{showAll ? "Nenhum paciente cadastrado." : "Nenhum paciente cadastrado hoje."}</p>
      ) : (
        <div className="overflow-x-auto mt-4 rounded-2xl border border-slate-200/80 bg-white">
          <table className="w-full text-sm min-w-[480px]">
            <thead className="table-head"><tr><th>Paciente</th><th>Telefone</th><th>Cadastrado em</th></tr></thead>
            <tbody>
              {clients.map((c, i) => (
                <tr key={i} className="table-row border-b border-slate-100 last:border-0">
                  <td className="px-3 py-2.5">{c.name}</td>
                  <td className="px-3 py-2.5">{c.phone ?? "—"}</td>
                  <td className="px-3 py-2.5">{fmtDate(c.createdAt.toISOString())}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </BiShell>
  );
}
