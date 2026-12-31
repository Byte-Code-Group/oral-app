import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, listUserUnits, unitScope } from "@/lib/auth";
import { brl } from "@/lib/utils";
import { apiError } from "@/lib/apiError";

function pct(a: number, b: number): string {
  if (!b) return "0%";
  return `${((a / b) * 100).toFixed(1).replace(".", ",")}%`;
}

export async function GET(req: NextRequest) {
  // Período do cálculo: ?mes=aaaa-mm; sem o parâmetro, o mês atual.
  const mesParam = req.nextUrl.searchParams.get("mes") ?? "";
  const m = /^(\d{4})-(\d{2})$/.exec(mesParam);
  const now = new Date();
  const periodYear = m ? Number(m[1]) : now.getFullYear();
  const periodMonth = m ? Number(m[2]) - 1 : now.getMonth();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const where = unitScope(user);
  try {
    const [units, chairs, clients, appointments, leads, users, stockProducts, stockMovements, packages, signatures, txs, installments] = await Promise.all([
      listUserUnits(user),
      prisma.chair.findMany({ where }),
      prisma.client.findMany({ where }),
      prisma.appointment.findMany({ where }),
      prisma.lead.findMany({ where }),
      prisma.user.findMany(),
      prisma.stockProduct.findMany({ where }),
      prisma.stockMovement.findMany({ where }),
      prisma.package.findMany(),
      prisma.digitalSignature.findMany(),
      prisma.financialTransaction.findMany({ where }),
      prisma.installment.findMany({ where }),
    ]);

    // Colunas = todas as unidades cadastradas (unidade nova aparece sozinha).
    const UNIT_NAMES = units.map((u) => u.name);
    const byUnit = <T extends { unitId: string | null }>(rows: T[]): Record<string, T[]> => {
      const out: Record<string, T[]> = {};
      for (const u of units) out[u.name] = rows.filter((r) => r.unitId === u.id);
      return out;
    };

    const chairsU = byUnit(chairs);
    const clientsU = byUnit(clients);
    const apptsU = byUnit(appointments);
    const leadsU = byUnit(leads);
    const txsU = byUnit(txs);
    const instU = byUnit(installments);
    const prodU = byUnit(stockProducts);
    const movU = byUnit(stockMovements);

    const dec = (d: Date) => d.getMonth() === periodMonth && d.getFullYear() === periodYear;
    // Data da agenda é só o dia, à meia-noite UTC.
    const decDay = (d: Date) => d.getUTCMonth() === periodMonth && d.getUTCFullYear() === periodYear;
    const apptClientIds = new Set(appointments.map((a) => a.clientId).filter(Boolean));

    type V = { total: string | number; units: Record<string, string | number> };
    const values: Record<string, V> = {};
    type Rows = { chairs: typeof chairs; clients: typeof clients; appts: typeof appointments; leads: typeof leads; txs: typeof txs; inst: typeof installments; prods: typeof stockProducts; movs: typeof stockMovements };
    const put = (key: string, fn: (rows: Rows) => number | string) => {
      const per: Record<string, number | string> = {};
      for (const name of UNIT_NAMES) per[name] = fn({ chairs: chairsU[name], clients: clientsU[name], appts: apptsU[name], leads: leadsU[name], txs: txsU[name], inst: instU[name], prods: prodU[name], movs: movU[name] });
      const total = fn({ chairs, clients, appts: appointments, leads, txs, inst: installments, prods: stockProducts, movs: stockMovements });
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
    put("Clínica Geral|Trat. do Mês", ({ appts }) => apptsSpec(appts, "Clínica Geral").filter((a) => decDay(a.date)).length);
    put("Clínica Geral|Efetivados n. de C.G.", ({ appts }) => apptsSpec(appts, "Clínica Geral").filter((a) => a.status === "Atendido").length);
    put("Clínica Geral|% Efet. C.G. sobre Orç.", ({ appts }) => pct(apptsSpec(appts, "Clínica Geral").filter((a) => a.status === "Atendido").length, apptsSpec(appts, "Clínica Geral").length));
    put("Clínica Geral|Media Parcelamento C.G.", ({ inst }) => {
      const rec = inst.filter((i) => i.kind === "Receber");
      return rec.length ? brl(rec.reduce((s, i) => s + Number(i.totalValue), 0) / rec.length) : "R$ 0,00";
    });
    for (const s of ["Prótese", "Implante", "Ortodontia"]) {
      put(`${s}|Tratamentos`, ({ appts }) => apptsSpec(appts, s).length);
      put(`${s}|Trat. do Mês`, ({ appts }) => apptsSpec(appts, s).filter((a) => decDay(a.date)).length);
      put(`${s}|Efetivados`, ({ appts }) => apptsSpec(appts, s).filter((a) => a.status === "Atendido").length);
    }
    put("Ortodontia|Assinaturas", () => packages.length);
    put("Agendas|Agendamentos", ({ appts }) => appts.length);
    put("Agendas|Faltas", ({ appts }) => appts.filter((a) => a.status === "Falta" || a.status === "Faltou").length);
    put("Agendas|Taxa de presença", ({ appts }) => pct(appts.length - appts.filter((a) => a.status === "Falta" || a.status === "Faltou").length, appts.length));
    put("Produtos|Vendas de produtos", ({ movs }) => movs.filter((m) => m.kind === "Saída").length);
    put("Produtos|Ticket médio produto", ({ prods }) => prods.length ? brl(prods.reduce((s, p) => s + Number(p.price), 0) / prods.length) : "R$ 0,00");
    put("Controles de Orto|Controles de orto", ({ appts }) => apptsSpec(appts, "Ortodontia").length);
    put("Controles de Orto|Cancelamentos de orto", ({ appts }) => apptsSpec(appts, "Ortodontia").filter((a) => a.status === "Cancelado").length);
    put("Sistema|Uso do Sistema", () => users.length);
    put("Sistema|Uso do Caixa", ({ txs }) => txs.length);
    const month = (list: typeof txs) => list.filter((t) => dec(t.createdAt));
    const sumKind = (list: typeof txs, kind: string) => list.filter((t) => t.kind === kind).reduce((acc, t) => acc + Number(t.amount), 0);
    put("Financeiro|Receitas do mês", ({ txs }) => brl(sumKind(month(txs), "Receita")));
    put("Financeiro|Despesas do mês", ({ txs }) => brl(sumKind(month(txs), "Despesa")));
    put("Financeiro|Saldo do mês", ({ txs }) => brl(sumKind(month(txs), "Receita") - sumKind(month(txs), "Despesa")));
    put("Financeiro|Lançamentos do mês", ({ txs }) => month(txs).length);
    put("Financeiro|Parcelas a receber", ({ inst }) => brl(inst.filter((i) => i.kind === "Receber").reduce((acc, i) => acc + Number(i.remainingValue), 0)));
    put("Financeiro|Parcelas a pagar", ({ inst }) => brl(inst.filter((i) => i.kind === "Pagar").reduce((acc, i) => acc + Number(i.remainingValue), 0)));

    return NextResponse.json({ values, units: UNIT_NAMES });
  } catch (e) {
    return apiError(e, "desempenho");
  }
}
