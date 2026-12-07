
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  try {
    if (body.favorite) await prisma.favoriteModule.upsert({ where: { userId_module: { userId: user.id, module: body.module } }, update: {}, create: { userId: user.id, module: body.module } });
    else await prisma.favoriteModule.deleteMany({ where: { userId: user.id, module: body.module } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: true }); }
}
