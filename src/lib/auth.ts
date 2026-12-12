
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./prisma";
export const SESSION_COOKIE = "oral_session";
export const UNIT_COOKIE = "oral_unit";
let warnedDefaultSecret = false;
function secret(): string {
  if (!process.env.SESSION_SECRET && process.env.NODE_ENV === "production" && !warnedDefaultSecret) {
    warnedDefaultSecret = true;
    console.warn("SESSION_SECRET não definido: usando segredo de desenvolvimento. Defina SESSION_SECRET no servidor.");
  }
  return process.env.SESSION_SECRET || "dev-only-change-me-oral-app-1234567890abcdef";
}
export function signSession(userId: string, days: number): string {
  const exp = Date.now() + days * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${exp}`;
  const sig = createHmac("sha256", secret()).update(payload).digest("hex");
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}
export async function verifySession(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [userId, exp, sig] = decoded.split(".");
    if (!userId || !exp || !sig) return null;
    if (Date.now() > Number(exp)) return null;
    const expected = createHmac("sha256", secret()).update(`${userId}.${exp}`).digest("hex");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return userId;
  } catch { return null; }
}
export async function getCurrentUser() {
  const jar = await cookies();
  const userId = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  try { return await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } }); } catch { return null; }
}

/** Administrador: perfil "Administrador" ou permissão "todos". */
export function isAdmin(user: { profile?: { name: string; permissions: string } | null } | null): boolean {
  if (!user?.profile) return false;
  return user.profile.name === "Administrador" || user.profile.permissions.split(",").map((x) => x.trim()).includes("todos");
}

/** Opções padrão dos cookies de sessão/unidade. */
export function cookieOptions(maxAgeDays: number) {
  return {
    httpOnly: true,
    path: "/",
    maxAge: maxAgeDays * 86400,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

/** Cookie de unidade assinado: o navegador não troca a unidade na mão. */
export function signUnitCookie(unitId: string): string {
  const sig = createHmac("sha256", secret()).update(`unit:${unitId}`).digest("hex");
  return Buffer.from(`${unitId}.${sig}`).toString("base64url");
}
export function verifyUnitCookie(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [unitId, sig] = decoded.split(".");
    if (!unitId || !sig) {
      // Cookie antigo sem assinatura: aceita só se for um id plausível;
      // ele é regravado assinado na próxima seleção de unidade.
      return /^[a-z0-9]{20,}$/i.test(token) ? token : null;
    }
    const expected = createHmac("sha256", secret()).update(`unit:${unitId}`).digest("hex");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return unitId;
  } catch { return null; }
}
export async function getCurrentUnitId(): Promise<string | null> {
  const jar = await cookies();
  const cookieId = verifyUnitCookie(jar.get(UNIT_COOKIE)?.value);
  try {
    if (cookieId) {
      const unit = await prisma.unit.findUnique({ where: { id: cookieId }, select: { id: true } });
      if (unit) return unit.id;
    }
    // Sem unidade selecionada (ou cookie inválido): usa a primeira unidade
    // vinculada ao usuário (ex.: a conta da empresa de teste cai direto
    // nela); sem vínculo, a primeira unidade do sistema. Sem isto,
    // registros criados ficavam sem unidade e sumiam das listas depois
    // que o usuário selecionava uma unidade.
    const userId = await verifySession(jar.get(SESSION_COOKIE)?.value);
    if (userId) {
      const link = await prisma.userUnit.findFirst({
        where: { userId },
        orderBy: { unit: { createdAt: "asc" } },
        select: { unitId: true },
      });
      if (link) return link.unitId;
    }
    const first = await prisma.unit.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
    return first?.id ?? null;
  } catch { return cookieId ?? null; }
}
export async function getCurrentUnit() {
  const id = await getCurrentUnitId();
  if (!id) return null;
  try { return await prisma.unit.findUnique({ where: { id } }); } catch { return null; }
}
