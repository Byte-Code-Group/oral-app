
import Link from "next/link";
import { MODULES } from "@/lib/modules";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import WelcomeModal from "@/components/WelcomeModal";
import HomeGrid from "./HomeGrid";
export const dynamic = "force-dynamic";
export default async function InicioPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  let favs: string[] = [];
  try { if (user) favs = (await prisma.favoriteModule.findMany({ where: { userId: user.id } })).map((f) => f.module); } catch { favs = []; }
  const shown = sp.aba === "Favoritos" ? MODULES.filter((m) => favs.includes(m.slug)) : MODULES;
  return (
    <div>
      <WelcomeModal />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl text-primary">Menu inicial</h1>
        <span className="text-sm text-muted">Idioma: Português (Brasil) / PT</span>
      </div>
      <div className="flex gap-6 mt-3 border-b">
        <Link href="/oraldents/inicio" className={sp.aba === "Favoritos" ? "pb-2 text-muted" : "pb-2 border-b-2 border-magenta text-primary font-semibold"}>Todos</Link>
        <Link href="/oraldents/inicio?aba=Favoritos" className={sp.aba === "Favoritos" ? "pb-2 border-b-2 border-magenta text-primary font-semibold" : "pb-2 text-muted"}>Favoritos</Link>
      </div>
      {sp.aba === "Favoritos" && shown.length === 0 && <p className="text-muted mt-6">Nenhum módulo favoritado ainda. Clique na estrela de um módulo para favoritar.</p>}
      <HomeGrid modules={shown} favs={favs} userId={user?.id ?? null} />
    </div>
  );
}
