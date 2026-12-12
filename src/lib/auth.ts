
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
  try { return await prisma.user.findUnique({ where: { id: userId } }); } catch { return null; }
}
export async function getCurrentUnitId(): Promise<string | null> {
  const jar = await cookies();
  const cookieId = jar.get(UNIT_COOKIE)?.value;
  try {
    if (cookieId) {
      const unit = await prisma.unit.findUnique({ where: { id: cookieId }, select: { id: true } });
      if (unit) return unit.id;
    }
    // Sem unidade selecionada (ou cookie inválido): usa a primeira unidade.
    // Sem isto, registros criados ficavam sem unidade e sumiam das listas
    // depois que o usuário selecionava uma unidade.
    const first = await prisma.unit.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
    return first?.id ?? null;
  } catch { return cookieId ?? null; }
}
export async function getCurrentUnit() {
  const id = await getCurrentUnitId();
  if (!id) return null;
  try { return await prisma.unit.findUnique({ where: { id } }); } catch { return null; }
}
