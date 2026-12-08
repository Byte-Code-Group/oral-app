
import { NextRequest, NextResponse } from "next/server";
import { UNIT_COOKIE, getCurrentUser } from "@/lib/auth";
export async function POST(req: NextRequest) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const unitId = String(body.unitId || "");
  if (!unitId) return NextResponse.json({ error: "Unidade inválida." }, { status: 400 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(UNIT_COOKIE, unitId, { httpOnly: true, path: "/", maxAge: 30 * 86400 });
  return res;
}
