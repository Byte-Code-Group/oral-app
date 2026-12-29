import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSession, cookieOptions, SESSION_COOKIE } from "@/lib/auth";

const schema = z.object({ username: z.string().min(1), password: z.string().min(1), remember: z.boolean().optional() });

// Limite simples de tentativas por usuário+IP (memória do processo):
// 8 falhas em 15 minutos bloqueiam novas tentativas por 15 minutos.
const attempts = new Map<string, { fails: number; blockedUntil: number }>();
const MAX_FAILS = 8;
const WINDOW_MS = 15 * 60 * 1000;
// Hash descartável: usuário inexistente demora o mesmo que senha errada.
const DUMMY_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 400 });

  // O proxy acrescenta o IP real no fim; o começo é escrito pelo cliente.
  const ip = req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const key = `${parsed.data.username.toLowerCase()}|${ip}`;
  const entry = attempts.get(key);
  if (entry && entry.blockedUntil > Date.now()) {
    return NextResponse.json({ error: "Muitas tentativas de login. Aguarde alguns minutos e tente novamente." }, { status: 429 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { username: parsed.data.username } });
    const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      const fails = (entry?.fails ?? 0) + 1;
      attempts.set(key, { fails, blockedUntil: fails >= MAX_FAILS ? Date.now() + WINDOW_MS : 0 });
      return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 401 });
    }
    attempts.delete(key);
    const days = parsed.data.remember ? 30 : 1;
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, signSession(user.id, days), cookieOptions(days));
    return res;
  } catch (e) {
    console.error("login: falha no banco", e);
    return NextResponse.json({ error: "Serviço indisponível no momento. Tente novamente em alguns minutos." }, { status: 500 });
  }
}
