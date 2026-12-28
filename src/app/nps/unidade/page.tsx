import AuthShell from "@/components/AuthShell";
import { getCurrentUnitId, listUserUnits } from "@/lib/auth";
import { requireAuth } from "@/lib/requireAuth";
import NpsUnitForm from "./NpsUnitForm";

export const dynamic = "force-dynamic";

export default async function NpsUnidade() {
  const user = await requireAuth("/nps/login");
  let units: { id: string; name: string }[] = [];
  try { units = await listUserUnits(user); } catch { units = []; }
  return (
    <AuthShell title="Oraldents · NPS" subtitle="Selecione a unidade e o período.">
      {units.length === 0
        ? <p role="alert" className="alert alert-error mt-8">Nenhuma unidade disponível para a sua conta. Peça ao administrador para vincular uma unidade.</p>
        : <NpsUnitForm units={units} currentUnitId={await getCurrentUnitId()} />}
    </AuthShell>
  );
}
