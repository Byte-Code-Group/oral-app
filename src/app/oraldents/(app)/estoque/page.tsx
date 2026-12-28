import { Suspense } from "react";
import { getCurrentUser, listUserUnits } from "@/lib/auth";
import EstoqueClient from "./EstoqueClient";
export const dynamic = "force-dynamic";
export default async function EstoquePage() {
  const user = await getCurrentUser();
  let units: { id: string; name: string }[] = [];
  try { if (user) units = await listUserUnits(user); } catch { units = []; }
  return (<Suspense><EstoqueClient units={units} /></Suspense>);
}
