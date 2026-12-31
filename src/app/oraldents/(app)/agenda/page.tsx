import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { requireUnit } from "@/lib/requireAuth";
import AgendaClient from "./AgendaClient";
export const dynamic = "force-dynamic";
export default async function AgendaPage() {
  const unit = await requireUnit();
  const user = await getCurrentUser();
  let professionals: { id: string; name: string; cro: string | null; chair: string | null; specialty: string | null }[] = [];
  let appointments: { id: string; date: string; time: string; durationMin: number; status: string; procedureName: string | null; specialty: string | null; chairName: string | null; notes: string | null; createdAt: string; clientId: string | null; professionalId: string | null; client: { name: string; phone: string | null } | null; professional: { name: string } | null }[] = [];
  let clients: { id: string; name: string; phone: string | null }[] = [];
  let specialties: string[] = [];
  let chairs: string[] = [];
  let procedures: string[] = [];
  try {
    const pros = await prisma.professional.findMany({ where: { unitId: unit?.id }, include: { specialty: true } });
    professionals = pros.map((p) => ({ id: p.id, name: p.name, cro: p.cro, chair: p.chair, specialty: p.specialty?.name ?? null }));
    // Janela recente da agenda (não os 200 primeiros do banco): últimos 30 dias em diante.
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const appts = await prisma.appointment.findMany({ where: { unitId: unit?.id, date: { gte: since } }, include: { client: true, professional: true }, take: 1000, orderBy: [{ date: "asc" }, { time: "asc" }] });
    appointments = appts.map((a) => ({
      id: a.id, date: a.date.toISOString().slice(0, 10), time: a.time, durationMin: a.durationMin, status: a.status,
      procedureName: a.procedureName, specialty: a.specialty, chairName: a.chairName, notes: a.notes, createdAt: a.createdAt.toISOString(),
      clientId: a.clientId, professionalId: a.professionalId,
      client: a.client ? { name: a.client.name, phone: a.client.phone } : null,
      professional: a.professional ? { name: a.professional.name } : null,
    }));
    clients = (await prisma.client.findMany({ where: { unitId: unit?.id }, take: 500, orderBy: { name: "asc" } })).map((c) => ({ id: c.id, name: c.name, phone: c.phone }));
    specialties = (await prisma.specialty.findMany()).map((s) => s.name);
    chairs = (await prisma.chair.findMany({ where: { unitId: unit?.id }, orderBy: { name: "asc" } })).map((c) => c.name);
    procedures = (await prisma.procedure.findMany({ where: { OR: [{ sourceBlock: null }, { sourceBlock: "procedimentos-genericos" }] }, orderBy: { name: "asc" }, take: 500 })).map((p) => p.name);
  } catch (e) { console.error("agenda: falha ao carregar dados", e); }
  return (
    <Suspense fallback={null}>
    <AgendaClient
      professionals={professionals}
      appointments={appointments}
      clients={clients}
      specialties={specialties}
      chairs={chairs}
      procedures={procedures}
      unitName={unit?.name ?? "OralDents - Arcos"}
      userName={user?.displayName ?? "Gestao"}
    />
    </Suspense>
  );
}
