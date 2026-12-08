import { prisma } from "@/lib/prisma";
import { getCurrentUnit, getCurrentUser } from "@/lib/auth";
import AgendaClient from "./AgendaClient";
export const dynamic = "force-dynamic";
export default async function AgendaPage() {
  const unit = await getCurrentUnit();
  const user = await getCurrentUser();
  let professionals: { id: string; name: string; cro: string | null; chair: string | null; specialty: string | null }[] = [];
  let appointments: { id: string; date: string; time: string; durationMin: number; status: string; procedureName: string | null; notes: string | null; createdAt: string; client: { name: string; phone: string | null } | null; professional: { name: string } | null }[] = [];
  let clients: { id: string; name: string }[] = [];
  let specialties: string[] = [];
  try {
    const pros = await prisma.professional.findMany({ where: { unitId: unit?.id }, include: { specialty: true } });
    professionals = pros.map((p) => ({ id: p.id, name: p.name, cro: p.cro, chair: p.chair, specialty: p.specialty?.name ?? null }));
    const appts = await prisma.appointment.findMany({ where: { unitId: unit?.id }, include: { client: true, professional: true }, take: 200, orderBy: { time: "asc" } });
    appointments = appts.map((a) => ({
      id: a.id, date: a.date.toISOString().slice(0, 10), time: a.time, durationMin: a.durationMin, status: a.status,
      procedureName: a.procedureName, notes: a.notes, createdAt: a.createdAt.toISOString(),
      client: a.client ? { name: a.client.name, phone: a.client.phone } : null,
      professional: a.professional ? { name: a.professional.name } : null,
    }));
    clients = (await prisma.client.findMany({ take: 100 })).map((c) => ({ id: c.id, name: c.name }));
    specialties = (await prisma.specialty.findMany()).map((s) => s.name);
  } catch { /* sem banco */ }
  if (professionals.length === 0) professionals = [
    { id: "p1", name: "Dra. Ana Paula Exemplo", cro: "MG-072040", chair: "Consultório 2", specialty: "Clínica Geral" },
    { id: "p2", name: "Dr. Carlos Henrique Exemplo", cro: "25929", chair: "Consultório 1", specialty: "Ortodontia" },
  ];
  return (
    <AgendaClient
      professionals={professionals}
      appointments={appointments}
      clients={clients}
      specialties={specialties}
      unitName={unit?.name ?? "OralDents - Arcos"}
      userName={user?.displayName ?? "Gestao"}
    />
  );
}
