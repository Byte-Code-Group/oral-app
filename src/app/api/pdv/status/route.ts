
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { apiError } from "@/lib/apiError";
export async function POST(req: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { id, field, value } = body as { id: string; field: string; value: string };
  const allowed = ["clinicStatus", "anamnesisStatus", "q1Status", "indicatedFriend", "installmentStatus", "approvalStatus", "q2Status", "rescheduled"];
  if (!id || !allowed.includes(field)) return NextResponse.json({ error: "Campo inválido." }, { status: 400 });
  try {
    const row = await prisma.pdvAttendance.update({ where: { id }, data: { [field]: value } });
    return NextResponse.json({ row });
  } catch (e) { return apiError(e, "pdv status"); }
}
