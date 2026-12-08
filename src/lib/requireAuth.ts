import { redirect } from "next/navigation";
import { getCurrentUser } from "./auth";

/** Exige sessão (o mesmo login do ERP) e redireciona para a página de login indicada quando não há. */
export async function requireAuth(loginHref: string) {
  const user = await getCurrentUser();
  if (!user) redirect(loginHref);
  return user;
}
