import { prisma } from "@/lib/prisma";
import BiLoginForm from "./BiLoginForm";

export const dynamic = "force-dynamic";

export default async function BiLogin() {
  let units: { id: string; name: string }[] = [];
  try { units = await prisma.unit.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }); } catch { units = []; }
  return <BiLoginForm units={units} />;
}
