import Sidebar from "@/components/Sidebar";
import { getCurrentUser, getCurrentUnit } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unit = await getCurrentUnit();
  let units: { id: string; name: string }[] = [];
  try { units = (await prisma.unit.findMany({ orderBy: { name: "asc" } })).map((u) => ({ id: u.id, name: u.name })); } catch { units = []; }
  return (
    <div className="flex min-h-screen">
      <Sidebar unitName={unit?.name ?? "OralDents - Arcos"} userName={user?.displayName ?? "Gestao"} units={units} />
      <main className="flex-1 p-6 md:p-8 min-w-0">
        <div className="flex justify-end mb-4 text-base text-muted"><span>📍 Você está em: <a href="/oraldents/selecionar-unidade" className="text-primary underline">{unit?.name ?? "OralDents - Arcos"}</a></span></div>
        {children}
      </main>
    </div>
  );
}
