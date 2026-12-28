
import { NextRequest, NextResponse } from "next/server";
import { UNIT_COOKIE, allowedUnitIds, cookieOptions, getCurrentUser, signUnitCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const unitId = String(body.unitId || "");
  if (!unitId) return NextResponse.json({ error: "Unidade inválida." }, { status: 400 });
  const allowed = allowedUnitIds(user);
  if (allowed && !allowed.includes(unitId)) return NextResponse.json({ error: "Você não tem acesso a esta unidade. Fale com o administrador." }, { status: 403 });
  const unit = await prisma.unit.findUnique({ where: { id: unitId }, select: { id: true } }).catch(() => null);
  if (!unit) return NextResponse.json({ error: "Unidade não encontrada." }, { status: 404 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(UNIT_COOKIE, signUnitCookie(unit.id), cookieOptions(30));
  return res;
}
