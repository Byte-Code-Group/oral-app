import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCurrentUnitId } from "@/lib/auth";
import AuthShell from "@/components/AuthShell";
import SelectUnitForm from "./SelectUnitForm";
export const dynamic = "force-dynamic";
export default async function SelectUnitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/oraldents/login");
  const currentUnitId = await getCurrentUnitId();
  let units: { id: string; name: string }[] = [];
  try { units = await prisma.unit.findMany({ orderBy: { name: "asc" } }); } catch { units = []; }
  if (units.length === 0) units = [
    { id: "arcos", name: "OralDents - Arcos" }, { id: "bambui", name: "OralDents - Bambui" },
    { id: "formiga", name: "OralDents - Formiga" }, { id: "piumhi", name: "OralDents - Piumhi" },
  ];
  return (
    <AuthShell title="Selecione uma unidade" subtitle="Escolha a unidade que você vai gerenciar nesta sessão.">
      <SelectUnitForm units={units} currentUnitId={currentUnitId} />
    </AuthShell>
  );
}
