
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import SelectUnitForm from "./SelectUnitForm";
export const dynamic = "force-dynamic";
export default async function SelectUnitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/oraldents/login");
  let units: { id: string; name: string }[] = [];
  try { units = await prisma.unit.findMany({ orderBy: { name: "asc" } }); } catch { units = []; }
  if (units.length === 0) units = [
    { id: "arcos", name: "OralDents - Arcos" }, { id: "bambui", name: "OralDents - Bambui" },
    { id: "formiga", name: "OralDents - Formiga" }, { id: "piumhi", name: "OralDents - Piumhi" },
  ];
  return (
    <div className="min-h-screen bg-bgsoft flex items-center justify-center p-6">
      <div className="card p-8 w-full max-w-md">
        <h1 className="text-2xl text-primary">Selecione uma unidade</h1>
        <p className="text-muted mt-1">Selecione uma unidade para entrar.</p>
        <SelectUnitForm units={units} />
      </div>
    </div>
  );
}
