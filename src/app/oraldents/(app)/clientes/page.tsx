import { getCurrentUser } from "@/lib/auth";
import ClientesHub from "@/components/ClientesHub";
export const dynamic = "force-dynamic";
export default async function ClientesPage() {
  const user = await getCurrentUser();
  return <ClientesHub userName={user?.displayName ?? "Gestao"} />;
}
