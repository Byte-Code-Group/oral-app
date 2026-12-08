
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, UNIT_COOKIE } from "@/lib/auth";
export async function POST(req: NextRequest) {
  // Volta para o login no MESMO servidor que recebeu o pedido (antes era
  // "http://localhost" fixo, o que jogava o usuário para o localhost dele).
  const res = NextResponse.redirect(new URL("/oraldents/login", req.url));
  res.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
  res.cookies.set(UNIT_COOKIE, "", { maxAge: 0, path: "/" });
  return res;
}
