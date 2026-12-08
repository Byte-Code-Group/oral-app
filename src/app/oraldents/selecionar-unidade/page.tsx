import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCurrentUnitId } from "@/lib/auth";
import Logo from "@/components/Logo";
import SelectUnitForm from "./SelectUnitForm";
export const dynamic = "force-dynamic";
export default async function SelectUnitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/oraldents/login");
  const currentUnitId = await getCurrentUnitId();
  let units: { id: string; name: string }[] = [];
  try { units = await prisma.unit.findMany({ orderBy: { name: "asc" } }); } catch { units = []; }
  if (units.length === 0) units = [
    { id: "arcos", name: "OralDents - Arcos" }, { id: "bambui", name: "OralDents - Bambui" },
    { id: "formiga", name: "OralDents - Formiga" }, { id: "piumhi", name: "OralDents - Piumhi" },
  ];
  return (
    <div className="flex min-h-screen">
      <div className="hidden md:block w-[40%] min-h-screen" style={{ background: "linear-gradient(160deg,#1E3A8A 0%,#2563EB 45%,#0ea5e9 110%), url(https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=1200&q=80) center/cover" }}>
        <div className="w-full h-full" style={{ background: "linear-gradient(160deg,rgba(30,58,138,0.85),rgba(37,99,235,0.55) 50%,rgba(14,165,233,0.35))" }} />
      </div>
      <div className="flex-1 bg-bgsoft flex items-center justify-center p-6">
        <div className="w-full max-w-[400px]">
          <Logo />
          <h1 className="text-center text-blue-600 font-light mt-6" style={{ fontSize: 20 }}>Selecione uma unidade</h1>
          <SelectUnitForm units={units} currentUnitId={currentUnitId} />
        </div>
      </div>
    </div>
  );
}
