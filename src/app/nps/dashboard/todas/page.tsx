
import NpsShell from "@/components/NpsShell";
import { currentMonthName, currentYear } from "@/lib/utils";
export const dynamic = "force-dynamic";
export default function Page() { return (<NpsShell title={`Dashboard: Todas unidades ${currentMonthName()}/${currentYear()}`}><p className="text-slate-500">Visão agregada de todas as unidades. Os cartões e painéis seguem o mesmo padrão da unidade selecionada (Arcos: 21 Opniões, NPS 48).</p><a href="/nps/dashboard" className="text-blue-600 underline">Ver unidade selecionada (Arcos)</a></NpsShell>); }
