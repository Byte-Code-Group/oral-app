
import { NextResponse } from "next/server";
import { SESSION_COOKIE, UNIT_COOKIE } from "@/lib/auth";
export async function POST() {
  // Location relativo: o navegador fica no domínio em que está. No Docker,
  // req.url traz "0.0.0.0" e mandava o usuário para uma página morta.
  const res = new NextResponse(null, { status: 303, headers: { Location: "/oraldents/login" } });
  res.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
  res.cookies.set(UNIT_COOKIE, "", { maxAge: 0, path: "/" });
  return res;
}
