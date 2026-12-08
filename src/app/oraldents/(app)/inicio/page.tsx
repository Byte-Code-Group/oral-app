import Link from "next/link";
import { MapPin } from "lucide-react";
import { MODULES } from "@/lib/modules";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCurrentUnit } from "@/lib/auth";
import WelcomeModal from "@/components/WelcomeModal";
import HomeGrid from "./HomeGrid";
export const dynamic = "force-dynamic";
export default async function InicioPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const unit = await getCurrentUnit();
  let favs: string[] = [];
  try { if (user) favs = (await prisma.favoriteModule.findMany({ where: { userId: user.id } })).map((f) => f.module); } catch { favs = []; }
  const shown = sp.aba === "Favoritos" ? MODULES.filter((m) => favs.includes(m.slug)) : MODULES;
  const unitName = unit?.name ?? "OralDents - Arcos";
  return (
    <div>
      <WelcomeModal />
      <div className="bg-white rounded-xl px-6 pt-4 pb-3 shadow-sm border border-slate-200">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-slate-900 font-light" style={{ fontSize: 24 }}>Menu inicial</h1>
          <div className="flex items-start gap-5">
            <span className="text-base text-gray-700 flex items-center gap-1.5 pt-1"><span aria-hidden="true">🇧🇷</span> PT <span className="text-xs">▾</span></span>
            <span className="flex items-start gap-1.5">
              <span className="text-blue-600 leading-none pt-0.5 inline-flex" aria-hidden="true"><MapPin size={17} /></span>
              <span>
                <span className="block text-xs text-slate-500">Você está em:</span>
                <span className="block text-sm text-gray-800">{unitName}</span>
              </span>
            </span>
          </div>
        </div>
        <div className="flex gap-8 mt-2">
          <Link href="/oraldents/inicio" className={sp.aba === "Favoritos" ? "pb-2 text-slate-500 text-lg" : "pb-2 border-b-[3px] border-blue-600 text-slate-900 font-semibold text-lg"}>Todos</Link>
          <Link href="/oraldents/inicio?aba=Favoritos" className={sp.aba === "Favoritos" ? "pb-2 border-b-[3px] border-blue-600 text-slate-900 font-semibold text-lg" : "pb-2 text-slate-500 text-lg"}>Favoritos</Link>
        </div>
      </div>
      {sp.aba === "Favoritos" && shown.length === 0 && <p className="text-slate-500 mt-6">Nenhum módulo favoritado ainda. Clique na estrela de um módulo para favoritar.</p>}
      <HomeGrid modules={shown} favs={favs} userId={user?.id ?? null} />
    </div>
  );
}
