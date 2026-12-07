
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSession, SESSION_COOKIE } from "@/lib/auth";
const schema = z.object({ username: z.string().min(1), password: z.string().min(1), remember: z.boolean().optional() });
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 400 });
  try {
    const user = await prisma.user.findUnique({ where: { username: parsed.data.username } });
    if (!user) return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 401 });
    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 401 });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, signSession(user.id, parsed.data.remember ? 30 : 1), { httpOnly: true, path: "/", maxAge: (parsed.data.remember ? 30 : 1) * 86400 });
    return res;
  } catch (e) {
    console.error("login: falha no banco", e);
    return NextResponse.json({ error: "Banco de dados indisponível. Rode docker compose up e npx prisma migrate dev." }, { status: 500 });
  }
}
