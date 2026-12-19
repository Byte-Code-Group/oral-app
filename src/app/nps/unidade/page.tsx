import AuthShell from "@/components/AuthShell";
import { prisma } from "@/lib/prisma";
import { getCurrentUnitId } from "@/lib/auth";
import NpsUnitForm from "./NpsUnitForm";

export const dynamic = "force-dynamic";

export default async function NpsUnidade() {
  let units: { id: string; name: string }[] = [];
  try { units = await prisma.unit.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }); } catch { units = []; }
  return (
    <AuthShell title="Oraldents · NPS" subtitle="Selecione a unidade e o período.">
      {units.length === 0
        ? <p role="alert" className="alert alert-error mt-8">Não foi possível carregar as unidades. Recarregue a página.</p>
        : <NpsUnitForm units={units} currentUnitId={await getCurrentUnitId()} />}
    </AuthShell>
  );
}
