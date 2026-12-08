import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const UNIT_NAMES = ["OralDents - Arcos", "OralDents - Bambui", "OralDents - Formiga", "OralDents - Piumhi"];

function pct(a: number, b: number): string {
  if (!b) return "0%";
  return `${((a / b) * 100).toFixed(1).replace(".", ",")}%`;
}

export async function GET() {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  try {
    const [units, chairs, clients, appointments, leads, users, stockProducts, stockMovements, packages, signatures, txs, installments] = await Promise.all([
      prisma.unit.findMany(),
      prisma.chair.findMany(),
      prisma.client.findMany(),
      prisma.appointment.findMany(),
      prisma.lead.findMany(),
      prisma.user.findMany(),
      prisma.stockProduct.findMany(),
      prisma.stockMovement.findMany(),
      prisma.package.findMany(),
      prisma.digitalSignature.findMany(),
      prisma.financialTransaction.findMany(),
      prisma.installment.findMany(),
    ]);

    const unitIds = UNIT_NAMES.map((n) => units.find((u) => u.name === n)?.id ?? null);
    const byUnit = <T,>(rows: T[], getUnit: (r: T) => string | null | undefined): Record<string, T[]> => {
      const out: Record<string, T[]> = {};
      for (const name of UNIT_NAMES) out[name] = [];
      for (const r of rows) {
        const uid = getUnit(r);
        const idx = unitIds.indexOf(uid ?? null);
        if (idx >= 0) out[UNIT_NAMES[idx]].push(r);
      }
      return out;
    };

    const chairsU = byUnit(chairs, (c) => c.unitId);
    const clientsU = byUnit(clients, (c) => c.unitId);
    const apptsU = byUnit(appointments, (a) => a.unitId);
    const leadsU = byUnit(leads, (l) => l.unitId);

    const dec = (d: Date) => d.getMonth() === 11 && d.getFullYear() === 2026;
    const apptClientIds = new Set(appointments.map((a) => a.clientId).filter(Boolean));

    type V = { total: string | number; units: Record<string, string | number> };
    const values: Record<string, V> = {};
    const put = (key: string, fn: (rows: { chairs: typeof chairs; clients: typeof clients; appts: typeof appointments; leads: typeof leads }) => number | string) => {
      const per: Record<string, number | string> = {};
      for (const name of UNIT_NAMES) per[name] = fn({ chairs: chairsU[name], clients: clientsU[name], appts: apptsU[name], leads: leadsU[name] });
      const total = fn({ chairs, clients, appts: appointments, leads });
      values[key] = { total, units: per };
    };

    const spec = (s: string) => (a: (typeof appointments)[number]) => (a.specialty ?? "Clínica Geral") === s;
    const apptsSpec = (list: typeof appointments, s: string) => list.filter(spec(s));

    put("Cadeira|Cadeiras", ({ chairs }) => chairs.length);
    put("Captação|n. Ficha Rapida", ({ leads }) => leads.length);
    put("Captação|n. F. Rapida s/ Acao", ({ leads }) => leads.filter((l) => l.status === "Novo").length);
    put("Captação|% Cadast/Ficha Rapida", ({ clients, leads }) => pct(clients.length, leads.length));
    put("Captação|n. Cadastrados 30D", ({ clients }) => clients.filter((c) => dec(c.createdAt)).length);
    put("Captação|% Cadastr/Med.Cadastr", ({ clients }) => pct(clients.filter((c) => dec(c.createdAt)).length, clients.length / 12));
    put("Captação|Cadastrados 30D / Cadeira", ({ clients, chairs }) => chairs.length ? (clients.filter((c) => dec(c.createdAt)).length / chairs.length).toFixed(1).replace(".", ",") : "0");
    put("Captação|n. Fidelizados", ({ clients }) => clients.filter((c) => c.agreement).length);
    put("Captação|% Orto Finaliz/Orto Efet.", ({ appts }) => pct(apptsSpec(appts, "Ortodontia").filter((a) => a.status === "Atendido").length, apptsSpec(appts, "Ortodontia").length));
    put("Captação|Finalizados de ORTO", ({ appts }) => apptsSpec(appts, "Ortodontia").filter((a) => a.status === "Atendido").length);
    put("Captação|Cad. Sem Tratamento", ({ clients }) => clients.filter((c) => !apptClientIds.has(c.id)).length);
    put("Captação|% Cadastro s/ Tratamen.", ({ clients }) => pct(clients.filter((c) => !apptClientIds.has(c.id)).length, clients.length));
    put("Captação|Pacientes Unicos", ({ appts }) => new Set(appts.map((a) => a.clientId).filter(Boolean)).size);
    put("Captação|Pacientes Unicos - C.G.", ({ appts }) => new Set(apptsSpec(appts, "Clínica Geral").map((a) => a.clientId).filter(Boolean)).size);
    put("Captação|% Indicados / Cadastr", ({ clients }) => pct(clients.filter((c) => c.origin === "Indicação").length, clients.length));
    put("Captação IND|Cadastro Panfletagem Mês", ({ leads }) => leads.filter((l) => l.origin === "Panfletagem").length);
    put("Captação IND|Pac Únicos", ({ appts }) => new Set(appts.map((a) => a.clientId).filter(Boolean)).size);
    put("Clínica Geral|Tratamentos", ({ appts }) => apptsSpec(appts, "Clínica Geral").length);
    put("Clínica Geral|Trat. do Mês", ({ appts }) => apptsSpec(appts, "Clínica Geral").filter((a) => dec(a.date)).length);
    put("Clínica Geral|Efetivados n. de C.G.", ({ appts }) => apptsSpec(appts, "Clínica Geral").filter((a) => a.status === "Atendido").length);
    put("Clínica Geral|% Efet. C.G. sobre Orç.", ({ appts }) => pct(apptsSpec(appts, "Clínica Geral").filter((a) => a.status === "Atendido").length, apptsSpec(appts, "Clínica Geral").length));
    put("Clínica Geral|Media Parcelamento C.G.", () => {
      const rec = installments.filter((i) => i.kind === "Receber");
      return rec.length ? `R$ ${(rec.reduce((s, i) => s + Number(i.totalValue), 0) / rec.length).toFixed(2).replace(".", ",")}` : "R$ 0,00";
    });
    for (const s of ["Prótese", "Implante", "Ortodontia"]) {
      put(`${s}|Tratamentos`, ({ appts }) => apptsSpec(appts, s).length);
      put(`${s}|Trat. do Mês`, ({ appts }) => apptsSpec(appts, s).filter((a) => dec(a.date)).length);
      put(`${s}|Efetivados`, ({ appts }) => apptsSpec(appts, s).filter((a) => a.status === "Atendido").length);
    }
    put("Ortodontia|Assinaturas", () => packages.length);
    put("Agendas|Agendamentos", ({ appts }) => appts.length);
    put("Agendas|Faltas", ({ appts }) => appts.filter((a) => a.status === "Falta" || a.status === "Faltou").length);
    put("Agendas|Taxa de presença", ({ appts }) => pct(appts.length - appts.filter((a) => a.status === "Falta" || a.status === "Faltou").length, appts.length));
    put("Produtos|Vendas de produtos", () => stockMovements.length);
    put("Produtos|Ticket médio produto", () => stockProducts.length ? `R$ ${(stockProducts.reduce((s, p) => s + Number(p.price), 0) / stockProducts.length).toFixed(2).replace(".", ",")}` : "R$ 0,00");
    put("Controles de Orto|Controles de orto", ({ appts }) => apptsSpec(appts, "Ortodontia").length);
    put("Controles de Orto|Cancelamentos de orto", () => 0);
    put("Sistema|Uso do Sistema", () => users.length);
    put("Sistema|USO Qualidade", () => "0%");
    put("Sistema|Uso do Caixa", () => txs.length);
    put("Sistema|% de Cadeados Abertos", () => "0%");

    return NextResponse.json({ values });
  } catch (e) {
    return NextResponse.json({ values: {}, error: String(e) }, { status: 500 });
  }
}
