import { redirect } from "next/navigation";
import { getCurrentUser, getCurrentUnitId, isAdmin, listUserUnits } from "@/lib/auth";
import AuthShell from "@/components/AuthShell";
import SelectUnitForm from "./SelectUnitForm";
export const dynamic = "force-dynamic";
export default async function SelectUnitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/oraldents/login");
  const currentUnitId = await getCurrentUnitId();
  let units: { id: string; name: string }[] = [];
  try { units = await listUserUnits(user); } catch { units = []; }
  if (units.length === 0 && !isAdmin(user)) return (
    <AuthShell title="Sem unidade vinculada" subtitle="Sua conta ainda não tem acesso a nenhuma unidade.">
      <p role="alert" className="alert alert-error mt-6">Peça ao administrador para vincular uma unidade em Configurações › Clínica › Permissões.</p>
      <form action="/api/auth/logout" method="post" className="mt-4"><button className="btn-primary auth-submit">Sair</button></form>
    </AuthShell>
  );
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
