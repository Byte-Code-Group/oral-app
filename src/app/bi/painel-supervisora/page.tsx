import Link from "next/link";
import BiShell from "@/components/BiShell";
import { requireAuth } from "@/lib/requireAuth";
import { unitScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fmtDate, todayBR } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Painel supervisora: pacientes cadastrados hoje (ou todos, pelo filtro). */
export default async function Supervisora({ searchParams }: { searchParams: Promise<{ todos?: string }> }) {
  const user = await requireAuth("/bi/pages/login");
  const sp = await searchParams;
  const showAll = sp.todos === "1";
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  let clients: { name: string; phone: string | null; createdAt: Date }[] = [];
  let loadError = false;
  try {
    clients = await prisma.client.findMany({
      where: { ...unitScope(user), ...(showAll ? {} : { createdAt: { gte: start } }) },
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
      {loadError && <p role="alert" className="alert alert-error mb-4">Não foi possível carregar os pacientes. Recarregue a página para tentar novamente.</p>}
      <div className="tab-group flex-wrap" role="tablist" aria-label="Filtro de pacientes">
        <Link href="/bi/painel-supervisora" role="tab" aria-selected={!showAll} className={`tab-pill ${!showAll ? "active" : ""}`}>Pacientes cadastrados no dia</Link>
        <Link href="/bi/painel-supervisora?todos=1" role="tab" aria-selected={showAll} className={`tab-pill ${showAll ? "active" : ""}`}>Todos os pacientes</Link>
      </div>
      {clients.length === 0 ? (
        <div className="card empty-state mt-4">{showAll ? "Nenhum paciente cadastrado." : "Nenhum paciente cadastrado hoje."}</div>
      ) : (
        <div className="table-wrap mt-4">
          <table className="data-table min-w-[480px]">
            <thead><tr><th>Paciente</th><th>Telefone</th><th>Cadastrado em</th></tr></thead>
            <tbody>
              {clients.map((c, i) => (
                <tr key={i}>
                  <td>{c.name}</td>
                  <td>{c.phone ?? "—"}</td>
                  <td>{fmtDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </BiShell>
  );
}
