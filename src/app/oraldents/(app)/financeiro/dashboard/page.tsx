import { prisma } from "@/lib/prisma";
import { requireUnit } from "@/lib/requireAuth";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BoletosDashboard from "./BoletosDashboard";
export const dynamic = "force-dynamic";
export default async function FinanceiroDashboard() {
  const unitId = (await requireUnit())?.id;
  let invoices: { id: string; number: string; clientName: string; total: number; status: string; installment: string | null; dueDate: string | null; paidDate: string | null; billing: string | null; createdAt: string }[] = [];
  try {
    const rows = await prisma.invoice.findMany({ where: { installment: { not: null }, ...(unitId ? { unitId } : {}) }, orderBy: { dueDate: "asc" }, take: 5000 });
    invoices = rows.map((r) => ({
      id: r.id, number: r.number, clientName: r.clientName, total: Number(r.total), status: r.status,
      installment: r.installment, dueDate: r.dueDate ? r.dueDate.toISOString().slice(0, 10) : null,
      paidDate: r.paidDate ? r.paidDate.toISOString().slice(0, 10) : null, billing: r.billing,
      createdAt: r.createdAt.toISOString().slice(0, 10),
    }));
  } catch { /* sem banco: mostra zeros e estados vazios */ }
  return (
    <div>
      <SectionHeader title="Dashboard Financeiro" icon={<ModuleIcon slug="financeiro" size={20} />} />
      <BoletosDashboard invoices={invoices} />
      <VoltarButton />
    </div>
  );
}
