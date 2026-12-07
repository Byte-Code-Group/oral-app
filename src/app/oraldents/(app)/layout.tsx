
import Sidebar from "@/components/Sidebar";
import { getCurrentUser, getCurrentUnit } from "@/lib/auth";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unit = await getCurrentUnit();
  return (
    <div className="flex min-h-screen">
      <Sidebar unitName={unit?.name ?? "OralDents - Arcos"} userName={user?.displayName ?? "Gestao"} />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex justify-end mb-3 text-sm text-muted"><span>📍 Você está em: <a href="/oraldents/selecionar-unidade" className="text-primary underline">{unit?.name ?? "OralDents - Arcos"}</a></span></div>
        {children}
      </main>
    </div>
  );
}
