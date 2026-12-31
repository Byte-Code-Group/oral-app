import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, listUserUnits, unitScope } from "@/lib/auth";
import { brl } from "@/lib/utils";
import { apiError } from "@/lib/apiError";

function pct(a: number, b: number): string {
  if (!b) return "—";
  return `${((a / b) * 100).toFixed(1).replace(".", ",")}%`;
}
const LEAD_ORIGENS = ["3S", "Facebook", "Google", "Indicação (Cap. Interna)", "Instagram", "Panfletagem", "Parceria (Urna)", "Projeto empresa (Convênio)", "Projeto Escola", "Site", "W3V"];

/**
 * Desempenho do mês escolhido: todo KPI de período filtra pelo mês
 * (agenda pela data, leads/clientes pelo cadastro, financeiro pelo
 * pagamento). KPI de saldo atual vem rotulado "(saldo atual)" para não
 * fingir que é do mês. Nada de zero fixo nem definição torta: ticket
 * médio é receita paga ÷ atendimentos, venda de produto é saída de
 * estoque do mês, contratos ativos são convênios/contratos ativos.
 */
export async function GET(req: NextRequest) {
  const mesParam = req.nextUrl.searchParams.get("mes") ?? "";
  const m = /^(\d{4})-(\d{2})$/.exec(mesParam);
  const now = new Date();
  const periodYear = m ? Number(m[1]) : now.getFullYear();
  const periodMonth = m ? Number(m[2]) - 1 : now.getMonth();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const where = unitScope(user);
  try {
    const [units, chairs, clients, appointments, leads, stockProducts, stockMovements, agreements, txs, installments, auditLogs] = await Promise.all([
      listUserUnits(user),
      prisma.chair.findMany({ where }),
      prisma.client.findMany({ where }),
      prisma.appointment.findMany({ where }),
      prisma.lead.findMany({ where }),
      prisma.stockProduct.findMany({ where }),
      prisma.stockMovement.findMany({ where }),
      prisma.agreement.findMany(),
      prisma.financialTransaction.findMany({ where }),
      prisma.installment.findMany({ where }),
      // Client gerado pode estar atrás do schema nesta máquina; no CI o generate roda.
      (prisma as unknown as { auditLog: { findMany: (args: unknown) => Promise<{ unitId: string | null; createdAt: Date }[]> } }).auditLog.findMany({ where }),
    ]);

    const UNIT_NAMES = units.map((u) => u.name);
    const byUnit = <T extends { unitId: string | null }>(rows: T[]): Record<string, T[]> => {
      const out: Record<string, T[]> = {};
      for (const u of units) out[u.name] = rows.filter((r) => r.unitId === u.id);
      return out;
    };
    const chairsU = byUnit(chairs), clientsU = byUnit(clients), apptsU = byUnit(appointments),
      leadsU = byUnit(leads), txsU = byUnit(txs), instU = byUnit(installments),
      prodU = byUnit(stockProducts), movU = byUnit(stockMovements), auditU = byUnit(auditLogs),
      agreeU = byUnit(agreements);

    const inMonth = (d: Date | null) => !!d && d.getMonth() === periodMonth && d.getFullYear() === periodYear;
    // Data da agenda/vencimento é só o dia, à meia-noite UTC.
    const inMonthDay = (d: Date | null) => !!d && d.getUTCMonth() === periodMonth && d.getUTCFullYear() === periodYear;
    const today = new Date(); today.setHours(0, 0, 0, 0);

    type Rows = {
      chairs: typeof chairs; clients: typeof clients; appts: typeof appointments; leads: typeof leads;
      txs: typeof txs; inst: typeof installments; prods: typeof stockProducts; movs: typeof stockMovements;
      audit: typeof auditLogs; agreements: typeof agreements;
    };
    type V = { total: string | number; units: Record<string, string | number> };
    const values: Record<string, V> = {};
    const put = (key: string, fn: (rows: Rows) => number | string) => {
      const per: Record<string, number | string> = {};
      for (const name of UNIT_NAMES) per[name] = fn({ chairs: chairsU[name], clients: clientsU[name], appts: apptsU[name], leads: leadsU[name], txs: txsU[name], inst: instU[name], prods: prodU[name], movs: movU[name], audit: auditU[name], agreements: agreeU[name] });
      values[key] = { total: fn({ chairs, clients, appts: appointments, leads, txs, inst: installments, prods: stockProducts, movs: stockMovements, audit: auditLogs, agreements }), units: per };
    };

    const spec = (s: string) => (a: (typeof appointments)[number]) => (a.specialty ?? "Clínica Geral") === s;
    const apptMonth = (list: typeof appointments) => list.filter((a) => inMonthDay(a.date));
    const done = (list: typeof appointments) => list.filter((a) => a.status.startsWith("Atendido"));
    const faltas = (list: typeof appointments) => list.filter((a) => a.status === "Falta" || a.status === "Faltou");
    const paidMonth = (list: typeof txs) => list.filter((t) => (t.status === "Pago" || t.paidDate) && inMonthDay(t.paidDate ?? t.dueDate ?? t.createdAt));
    const sumKind = (list: typeof txs, kind: string) => list.filter((t) => t.kind === kind).reduce((acc, t) => acc + Number(t.amount), 0);

    // --- Saldo atual (rotulado) ---
    put("Estrutura|Cadeiras (saldo atual)", ({ chairs }) => chairs.length);
    put("Estrutura|Clientes cadastrados (saldo atual)", ({ clients }) => clients.length);
    put("Estrutura|Contratos/convênios ativos (saldo atual)", ({ agreements }) => agreements.filter((a) => a.status === "Ativo").length);
    put("Estrutura|Produtos abaixo do mínimo (saldo atual)", ({ prods }) => prods.filter((p) => p.quantity <= p.minStock).length);
    put("Estrutura|Valor em estoque (saldo atual)", ({ prods }) => brl(prods.reduce((s, p) => s + p.quantity * Number(p.price), 0)));

    // --- Captação do mês ---
    put("Captação|Leads captados no mês", ({ leads }) => leads.filter((l) => inMonth(l.createdAt)).length);
    put("Captação|Leads novos sem ação (saldo atual)", ({ leads }) => leads.filter((l) => l.status === "Novo").length);
    put("Captação|Leads convertidos no mês", ({ leads }) => leads.filter((l) => (l.status === "Convertido" || l.convertedClientId) && inMonth(l.updatedAt)).length);
    put("Captação|% Conversão de leads do mês", ({ leads }) => {
      const month = leads.filter((l) => inMonth(l.createdAt));
      return pct(month.filter((l) => l.status === "Convertido" || l.convertedClientId).length, month.length);
    });
    put("Captação|Clientes novos no mês", ({ clients }) => clients.filter((c) => inMonth(c.createdAt)).length);
    put("Captação|Clientes novos por cadeira no mês", ({ clients, chairs }) => chairs.length ? (clients.filter((c) => inMonth(c.createdAt)).length / chairs.length).toFixed(1).replace(".", ",") : "—");
    put("Captação|Clientes com convênio (saldo atual)", ({ clients }) => clients.filter((c) => c.agreement).length);
    put("Captação|% Clientes indicados no mês", ({ clients }) => {
      const month = clients.filter((c) => inMonth(c.createdAt));
      return pct(month.filter((c) => c.referredBy || (c.origin ?? "").toLowerCase().includes("indica")).length, month.length);
    });
    put("Captação|Pacientes únicos atendidos no mês", ({ appts }) => new Set(done(apptMonth(appts)).map((a) => a.clientId).filter(Boolean)).size);
    for (const origem of LEAD_ORIGENS) {
      put(`Captação por origem|Leads ${origem} no mês`, ({ leads }) => leads.filter((l) => l.origin === origem && inMonth(l.createdAt)).length);
    }

    // --- Tratamentos do mês por especialidade ---
    for (const s of ["Clínica Geral", "Prótese", "Implante", "Ortodontia"]) {
      put(`${s}|Agendamentos no mês`, ({ appts }) => apptMonth(appts.filter(spec(s))).length);
      put(`${s}|Atendidos no mês`, ({ appts }) => done(apptMonth(appts.filter(spec(s)))).length);
      put(`${s}|% Efetivação no mês`, ({ appts }) => {
        const month = apptMonth(appts.filter(spec(s)));
        return pct(done(month).length, month.length);
      });
      put(`${s}|Cancelamentos no mês`, ({ appts }) => apptMonth(appts.filter(spec(s))).filter((a) => a.status === "Cancelado").length);
    }

    // --- Agenda do mês ---
    put("Agendas|Agendamentos no mês", ({ appts }) => apptMonth(appts).length);
    put("Agendas|Atendidos no mês", ({ appts }) => done(apptMonth(appts)).length);
    put("Agendas|Faltas no mês", ({ appts }) => faltas(apptMonth(appts)).length);
    put("Agendas|Cancelamentos no mês", ({ appts }) => apptMonth(appts).filter((a) => a.status === "Cancelado").length);
    put("Agendas|Taxa de presença no mês", ({ appts }) => {
      const month = apptMonth(appts);
      return pct(done(month).length, done(month).length + faltas(month).length);
    });
    put("Agendas|Retornos vencidos (saldo atual)", ({ appts }) => {
      const future = new Set(appts.filter((a) => a.date >= today && !a.status.startsWith("Atendido") && a.status !== "Cancelado" && a.status !== "Falta").map((a) => a.clientId));
      const last = new Map<string, Date>();
      for (const a of done(appts)) if (a.clientId && (!last.has(a.clientId) || a.date > last.get(a.clientId)!)) last.set(a.clientId, a.date);
      let count = 0;
      for (const [clientId, date] of last) if (!future.has(clientId) && (today.getTime() - date.getTime()) / 86400000 >= 30) count++;
      return count;
    });

    // --- Produtos / sistema ---
    put("Produtos|Saídas de estoque no mês", ({ movs }) => movs.filter((m) => m.kind === "Saída" && inMonth(m.createdAt)).reduce((s, m) => s + m.quantity, 0));
    put("Produtos|Entradas de estoque no mês", ({ movs }) => movs.filter((m) => m.kind === "Entrada" && inMonth(m.createdAt)).reduce((s, m) => s + m.quantity, 0));
    put("Sistema|Ações registradas no mês (auditoria)", ({ audit }) => audit.filter((a) => inMonth(a.createdAt)).length);
    put("Sistema|Lançamentos financeiros no mês", ({ txs }) => paidMonth(txs).length);

    // --- Financeiro ---
    put("Financeiro|Receitas pagas no mês", ({ txs }) => brl(sumKind(paidMonth(txs), "Receita")));
    put("Financeiro|Despesas pagas no mês", ({ txs }) => brl(sumKind(paidMonth(txs), "Despesa")));
    put("Financeiro|Saldo do mês", ({ txs }) => brl(sumKind(paidMonth(txs), "Receita") - sumKind(paidMonth(txs), "Despesa")));
    put("Financeiro|Ticket médio no mês", ({ txs, appts }) => {
      const atendidos = done(apptMonth(appts)).length;
      return atendidos ? brl(sumKind(paidMonth(txs), "Receita") / atendidos) : "—";
    });
    put("Financeiro|Parcelas a receber (saldo atual)", ({ inst }) => brl(inst.filter((i) => i.kind === "Receber").reduce((acc, i) => acc + Number(i.remainingValue), 0)));
    put("Financeiro|Parcelas a pagar (saldo atual)", ({ inst }) => brl(inst.filter((i) => i.kind === "Pagar").reduce((acc, i) => acc + Number(i.remainingValue), 0)));
    put("Financeiro|A receber vencido (saldo atual)", ({ inst }) => brl(inst
      .filter((i) => i.kind === "Receber" && Number(i.remainingValue) > 0 && i.dueDate && i.dueDate < today && i.status !== "Pago" && i.status !== "Cancelado")
      .reduce((acc, i) => acc + Number(i.remainingValue), 0)));
    put("Financeiro|% Inadimplência (saldo atual)", ({ inst }) => {
      const open = inst.filter((i) => i.kind === "Receber" && Number(i.remainingValue) > 0);
      const overdue = open.filter((i) => i.dueDate && i.dueDate < today && i.status !== "Pago" && i.status !== "Cancelado");
      return pct(overdue.reduce((a, i) => a + Number(i.remainingValue), 0), open.reduce((a, i) => a + Number(i.remainingValue), 0));
    });
    put("Financeiro|Valor médio da parcela a receber no mês", ({ inst }) => {
      const month = inst.filter((i) => i.kind === "Receber" && inMonthDay(i.dueDate));
      return month.length ? brl(month.reduce((s, i) => s + Number(i.totalValue), 0) / month.length) : "—";
    });

    return NextResponse.json({ values, units: UNIT_NAMES });
  } catch (e) {
    return apiError(e, "desempenho");
  }
}
