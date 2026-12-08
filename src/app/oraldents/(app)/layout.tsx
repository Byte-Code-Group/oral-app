import AppShell from "@/components/AppShell";
import { getCurrentUser, getCurrentUnit } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/oraldents/login");
  const unit = await getCurrentUnit();
  let units: { id: string; name: string }[] = [];
  let favs: string[] = [];
  try {
    units = (await prisma.unit.findMany({ orderBy: { name: "asc" } })).map((u) => ({ id: u.id, name: u.name }));
    if (user) favs = (await prisma.favoriteModule.findMany({ where: { userId: user.id } })).map((f) => f.module);
  } catch { /* sem banco: nav e seletor ficam com os padrões */ }
  return (
    <AppShell userName={user?.displayName ?? "Gestao"} units={units} currentUnitId={unit?.id ?? null} favSlugs={favs}>
      {children}
    </AppShell>
  );
}
