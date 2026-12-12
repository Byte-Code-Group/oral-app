
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { apiError } from "@/lib/apiError";
export async function POST(req: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { id, field, value } = body as { id: string; field: string; value: string };
  const allowed = ["clinicStatus", "anamnesisStatus", "q1Status", "indicatedFriend", "installmentStatus", "approvalStatus", "q2Status", "rescheduled"];
  const allowedValues = ["Pendente", "Concluido", "Faltou", "Cancelado", "Atraso superior ao tempo limite", "Indicação sem agendamento"];
  if (!id || !allowed.includes(field) || !allowedValues.includes(value)) return NextResponse.json({ error: "Campo ou valor inválido." }, { status: 400 });
  try {
    const row = await prisma.pdvAttendance.update({ where: { id }, data: { [field]: value } });
    return NextResponse.json({ row });
  } catch (e) { return apiError(e, "pdv status"); }
}
