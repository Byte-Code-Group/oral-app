import { NextResponse } from "next/server";
import { getCurrentUnit } from "@/lib/auth";
export async function GET() {
  try {
    const unit = await getCurrentUnit();
    return NextResponse.json({ name: unit?.name ?? "OralDents - Arcos" });
  } catch {
    return NextResponse.json({ name: "OralDents - Arcos" });
  }
}
