import { redirect } from "next/navigation";
import { getCurrentUnit, getCurrentUser, isAdmin } from "./auth";

/** Exige sessão (o mesmo login do ERP) e redireciona para a página de login indicada quando não há. */
export async function requireAuth(loginHref: string) {
  const user = await getCurrentUser();
  if (!user) redirect(loginHref);
  return user;
}

/** Unidade da sessão; usuário comum sem unidade vinculada vai para a tela que explica isso. */
export async function requireUnit() {
  const unit = await getCurrentUnit();
  if (!unit && !isAdmin(await getCurrentUser())) redirect("/oraldents/selecionar-unidade");
  return unit;
}
