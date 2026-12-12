
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { apiError } from "@/lib/apiError";
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const moduleName = typeof body.module === "string" ? body.module.trim() : "";
  if (!moduleName || moduleName.length > 64) return NextResponse.json({ error: "Módulo inválido." }, { status: 400 });
  try {
    if (body.favorite) await prisma.favoriteModule.upsert({ where: { userId_module: { userId: user.id, module: moduleName } }, update: {}, create: { userId: user.id, module: moduleName } });
    else await prisma.favoriteModule.deleteMany({ where: { userId: user.id, module: moduleName } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    // Nada de fingir sucesso: a estrela volta e o usuário é avisado.
    return apiError(e, "favorites");
  }
}
