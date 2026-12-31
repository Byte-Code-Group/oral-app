import AppShell from "@/components/AppShell";
import { getCurrentUser, isAdmin, listUserUnits } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireUnit } from "@/lib/requireAuth";
import { redirect } from "next/navigation";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/oraldents/login");
  const unit = await requireUnit();
  let units: { id: string; name: string }[] = [];
  let favs: string[] = [];
  try {
    units = await listUserUnits(user);
    if (user) favs = (await prisma.favoriteModule.findMany({ where: { userId: user.id } })).map((f) => f.module);
  } catch { /* sem banco: nav e seletor ficam com os padrões */ }
  return (
    <AppShell userName={user?.displayName ?? "Gestao"} units={units} currentUnitId={unit?.id ?? null} favSlugs={favs}
      allowedSlugs={isAdmin(user) || !user?.profile?.permissions?.trim() ? null : user.profile.permissions.split(",").map((x) => x.trim()).filter(Boolean)}>
      {children}
    </AppShell>
  );
}
