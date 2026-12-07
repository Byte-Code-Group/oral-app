
import { NextResponse } from "next/server";
import { SESSION_COOKIE, UNIT_COOKIE } from "@/lib/auth";
export async function POST() {
  const res = NextResponse.redirect(new URL("/oraldents/login", "http://localhost"));
  res.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
  res.cookies.set(UNIT_COOKIE, "", { maxAge: 0, path: "/" });
  return res;
}
