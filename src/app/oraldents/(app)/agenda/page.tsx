
import { prisma } from "@/lib/prisma";
import { getCurrentUnit } from "@/lib/auth";
import AgendaClient from "./AgendaClient";
export const dynamic = "force-dynamic";
const LEGEND: [string, string][] = [["Agendado","#f97316"],["Atendido","#16a34a"],["Atendido / Não Confirmado","#86efac"],["Falta","#dc2626"],["Bloqueio","#9ca3af"],["Em Atendimento","#2563eb"],["Confirmado","#166534"],["Remarcado","#eab308"],["Retorno","#991b1b"],["Avaliação","#ec4899"],["Manutenção Ortodôntica","#7c3aed"],["Sala de Espera","#1e3a8a"]];
export default async function AgendaPage() {
  const unit = await getCurrentUnit();
  let professionals: { id: string; name: string; cro: string; chair: string | null }[] = [];
  let appointments: { id: string; time: string; status: string; procedureName: string | null; client: { name: string } | null; professional: { name: string } | null }[] = [];
  let clients: { id: string; name: string }[] = [];
  try {
    professionals = await prisma.professional.findMany({ where: { unitId: unit?.id } });
    appointments = await prisma.appointment.findMany({ where: { unitId: unit?.id }, include: { client: true, professional: true }, take: 50 });
    clients = await prisma.client.findMany({ take: 50 });
  } catch { /* sem banco */ }
  if (professionals.length === 0) professionals = [{ id: "p1", name: "Dra. Ana Paula Exemplo", cro: "MG-072040", chair: "Consultório 2" }, { id: "p2", name: "Dr. Carlos Henrique Exemplo", cro: "25929", chair: "Consultório 1" }];
  return (
    <div className="bg-white rounded-lg p-6">
      <h1 className="text-2xl text-primary">Olá, Gestao</h1>
      <p className="text-muted text-sm">Carregando agenda — unidade: {unit?.name ?? "OralDents - Arcos"}</p>
      <AgendaClient professionals={professionals} appointments={appointments} clients={clients} legend={LEGEND} unitName={unit?.name ?? "OralDents - Arcos"} />
    </div>
  );
}
