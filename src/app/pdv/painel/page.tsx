
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/requireAuth";
import { listUserUnits, unitScope } from "@/lib/auth";
import { todayBR } from "@/lib/utils";
import PdvClient from "./PdvClient";
export const dynamic = "force-dynamic";
export default async function PdvPainel({ searchParams }: { searchParams: Promise<{ unidade?: string; periodo?: string }> }) {
  const user = await requireAuth("/pdv/login");
  const sp = await searchParams;
  const periodo = sp.periodo === "Tarde" ? "Tarde" : "Manhã";
  let rows: { id: string; time: string; patientName: string; professionalName: string; origin: string; specialty: string; clinicStatus: string; anamnesisStatus: string; indicationsDone: number; indicationsTotal: number; q1Status: string; indicatedFriend: string; installmentStatus: string; approvalStatus: string; q2Status: string; rescheduled: string; unit: { name: string } | null }[] = [];
  let units: { id: string; name: string }[] = [];
  try {
    units = await listUserUnits(user);
    const unit = units.find((u) => u.name === sp.unidade);
    rows = await prisma.pdvAttendance.findMany({ where: { period: periodo, ...(unit ? { unitId: unit.id } : unitScope(user)) }, include: { unit: true }, take: 50 });
  } catch (e) {
    console.error("pdv painel: falha ao carregar", e);
  }
  const title = sp.unidade ? `${sp.unidade} - ${todayBR()}` : `Todas as unidades - ${todayBR()}`;
  return <PdvClient rows={rows} units={units} periodo={periodo} title={title} selectedUnit={sp.unidade ?? ""} />;
}
