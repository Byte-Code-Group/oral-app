import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import EstoqueClient from "./EstoqueClient";
export const dynamic = "force-dynamic";
export default async function EstoquePage() {
  let units: { id: string; name: string }[] = [];
  try { units = (await prisma.unit.findMany({ orderBy: { name: "asc" } })).map((u) => ({ id: u.id, name: u.name })); } catch { units = []; }
  return (<Suspense><EstoqueClient units={units} /></Suspense>);
}
