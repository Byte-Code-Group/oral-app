
import { NextResponse } from "next/server";
import { getCurrentUnit, getCurrentUser } from "@/lib/auth";
export async function GET() {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const unit = await getCurrentUnit();
  return NextResponse.json({ id: unit?.id ?? null, name: unit?.name ?? null });
}
