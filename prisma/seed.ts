
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
const UNITS = ["OralDents - Arcos", "OralDents - Bambui", "OralDents - Formiga", "OralDents - Piumhi"];
const CHAIRS: Record<string, number> = { "OralDents - Arcos": 4, "OralDents - Bambui": 4, "OralDents - Formiga": 5, "OralDents - Piumhi": 6 };
async function main() {
  const hash = await bcrypt.hash("Admin@123", 10);
  const profile = await prisma.userProfile.upsert({ where: { name: "Administrador" }, update: {}, create: { name: "Administrador", permissions: "todos" } });
  const user = await prisma.user.upsert({ where: { username: "gestao" }, update: { passwordHash: hash, displayName: "Gestao", company: "Oraldents", profileId: profile.id }, create: { username: "gestao", passwordHash: hash, displayName: "Gestao", company: "Oraldents", profileId: profile.id } });
  const units: Record<string, { id: string }> = {};
  for (const name of UNITS) {
    const u = await prisma.unit.upsert({ where: { name }, update: {}, create: { name, city: name.split(" - ")[1] } });
    units[name] = u;
    await prisma.userUnit.upsert({ where: { userId_unitId: { userId: user.id, unitId: u.id } }, update: {}, create: { userId: user.id, unitId: u.id } });
    for (let i = 1; i <= CHAIRS[name]; i++) {
      await prisma.chair.create({ data: { name: `Consultório ${i}`, unitId: u.id } });
    }
  }
  const arcos = units["OralDents - Arcos"];
  const specs = ["Clínica Geral", "Ortodontia", "Implantodontia", "Prótese", "Endodontia"];
  const specRecs: Record<string, { id: string }> = {};
  for (const s of specs) specRecs[s] = await prisma.specialty.upsert({ where: { name: s }, update: {}, create: { name: s } });
  const pros = [
    { name: "Dra. Ana Paula Exemplo", cro: "MG-072040", spec: "Clínica Geral", chair: "Consultório 2" },
    { name: "Dr. Carlos Henrique Exemplo", cro: "25929", spec: "Ortodontia", chair: "Consultório 1" },
    { name: "Dra. Mariana Lopes Exemplo", cro: "MG-081122", spec: "Implantodontia", chair: "Consultório 3" },
    { name: "Dr. Pedro Almeida Exemplo", cro: "MG-093311", spec: "Prótese", chair: "Consultório 4" },
  ];
  for (const p of pros) await prisma.professional.create({ data: { name: p.name, cro: p.cro, specialtyId: specRecs[p.spec].id, unitId: arcos.id, chair: p.chair } });
  const procedures = [
    { name: "Avaliação Clínica", category: "Clínica Geral", price: 120 },
    { name: "Limpeza e Profilaxia", category: "Clínica Geral", price: 180 },
    { name: "Restauração", category: "Clínica Geral", price: 250 },
    { name: "Manutenção Ortodôntica", category: "Ortodontia", price: 200 },
    { name: "Implante Dentário", category: "Implantodontia", price: 3500 },
    { name: "Prótese Total", category: "Prótese", price: 2800 },
    { name: "Radiografia Panorâmica", category: "Clínica Geral", price: 150 },
  ];
  for (const p of procedures) {
    const pr = await prisma.procedure.create({ data: p });
    await prisma.procedureItem.create({ data: { name: p.name, procedureId: pr.id, price: p.price } });
    await prisma.priceTable.create({ data: { name: "Tabela Padrão 2026", procedureName: p.name, price: p.price } });
  }
  await prisma.package.create({ data: { name: "Pacote Ortodontia 12 meses", description: "Manutenções mensais + avaliação", price: 2400 } });
  for (const t of ["Odonto", "Orto", "Prótese", "Implante"]) await prisma.evaluation.create({ data: { type: t, name: `Avaliação ${t}`, description: `Avaliação de ${t} de exemplo` } });
  const clients = [
    { name: "Maria Silva Exemplo", cpfCnpj: "123.456.789-00", phone: "(37) 99999-0001", email: "maria.exemplo@email.com", origin: "Indicação" },
    { name: "João Santos Exemplo", cpfCnpj: "234.567.890-11", phone: "(37) 99999-0002", email: "joao.exemplo@email.com", origin: "Google" },
    { name: "Fernanda Costa Exemplo", cpfCnpj: "345.678.901-22", phone: "(37) 99999-0003", email: "fernanda.exemplo@email.com", origin: "Instagram" },
    { name: "Lucas Oliveira Exemplo", cpfCnpj: "456.789.012-33", phone: "(37) 99999-0004", email: "lucas.exemplo@email.com", origin: "Indicação" },
    { name: "Patrícia Mendes Exemplo", cpfCnpj: "567.890.123-44", phone: "(37) 99999-0005", email: "patricia.exemplo@email.com", origin: "Normal" },
  ];
  const clientRecs = [];
  for (const c of clients) clientRecs.push(await prisma.client.create({ data: { ...c, birthDate: new Date("1990-05-10"), address: "Rua Exemplo, 100 - Centro", city: "Arcos", agreement: "Particular", unitId: arcos.id } }));
  const professionals = await prisma.professional.findMany({ take: 4 });
  const statuses = ["Agendado", "Confirmado", "Atendido", "Agendado", "Confirmado"];
  for (let i = 0; i < 5; i++) {
    await prisma.appointment.create({ data: { date: new Date("2026-12-07T09:00:00"), time: `0${8 + i}:00`, clientId: clientRecs[i].id, professionalId: professionals[i % professionals.length].id, specialty: "Clínica Geral", procedureName: procedures[i].name, durationMin: 30, status: statuses[i], unitId: arcos.id } });
  }
  for (const a of ["Dentalvidas", "Oralvidas"]) {
    await prisma.agreement.create({ data: { name: a, kind: "Cadastro", status: "Ativo", value: 0 } });
    await prisma.agreement.create({ data: { name: `${a} - Acompanhamento`, kind: "Acompanhamento", status: "Ativo", value: 12500 } });
  }
  for (const name of ["Caixa Geral", "Banco Conta Corrente", "Cartão de Crédito"]) await prisma.financialAccount.create({ data: { name, kind: "Conta", unitId: arcos.id } });
  const txs = [
    { kind: "Receita", description: "Recebimento tratamento - Maria Silva Exemplo", amount: 1250, payerPayee: "Maria Silva Exemplo", status: "Pago", due: "2026-12-05" },
    { kind: "Receita", description: "Recebimento ortodontia - João Santos Exemplo", amount: 2200, payerPayee: "João Santos Exemplo", status: "Pago", due: "2026-12-06" },
    { kind: "Receita", description: "Recebimento prótese - Patrícia Mendes Exemplo", amount: 1800, payerPayee: "Patrícia Mendes Exemplo", status: "Pendente", due: "2026-12-20" },
    { kind: "Despesa", description: "Aluguel da clínica", amount: 3200, payerPayee: "Imobiliária Exemplo", status: "Pago", due: "2026-12-10" },
    { kind: "Despesa", description: "Material odontológico", amount: 850, payerPayee: "Fornecedor Exemplo", status: "Pendente", due: "2026-12-15" },
  ];
  for (const t of txs) await prisma.financialTransaction.create({ data: { kind: t.kind, description: t.description, amount: t.amount, payerPayee: t.payerPayee, status: t.status, dueDate: new Date(t.due + "T00:00:00"), paidDate: t.status === "Pago" ? new Date(t.due + "T00:00:00") : null, unitId: arcos.id } });
  await prisma.installment.create({ data: { description: "Parcela tratamento - Maria Silva Exemplo", totalValue: 2500, remainingValue: 1250, dueDate: new Date("2026-12-20"), status: "Pendente", clientName: "Maria Silva Exemplo", kind: "Receber", unitId: arcos.id } });
  await prisma.installment.create({ data: { description: "Parcela fornecedor - Material", totalValue: 1700, remainingValue: 850, dueDate: new Date("2026-12-15"), status: "Pendente", supplierName: "Fornecedor Exemplo", kind: "Pagar", unitId: arcos.id } });
  for (const l of [
    { name: "Camila Rocha Exemplo", phone: "(37) 98888-0001", origin: "Instagram", interest: "Ortodontia", status: "Novo" },
    { name: "Rafael Teixeira Exemplo", phone: "(37) 98888-0002", origin: "Google", interest: "Implante", status: "Em atendimento" },
    { name: "Beatriz Lima Exemplo", phone: "(37) 98888-0003", origin: "Indicação", interest: "Clareamento", status: "Agendado" },
  ]) await prisma.lead.create({ data: { ...l, unitId: arcos.id } });
  await prisma.supplier.create({ data: { name: "Fornecedor Exemplo Dental", cnpj: "12.345.678/0001-90", phone: "(31) 3333-0000" } });
  await prisma.manufacturer.create({ data: { name: "Fabricante Exemplo" } });
  const section = await prisma.stockSection.create({ data: { code: "SEC-001", name: "Almoxarifado Geral", unitId: arcos.id } });
  void section;
  for (const p of [
    { code: "PROD-001", name: "Resina Composta Exemplo", category: "Material", quantity: 42, minStock: 10, price: 89.9 },
    { code: "PROD-002", name: "Luva Descartável (caixa)", category: "Descartável", quantity: 8, minStock: 10, price: 45 },
    { code: "PROD-003", name: "Anestésico Odontológico", category: "Medicamento", quantity: 25, minStock: 5, price: 32.5 },
  ]) await prisma.stockProduct.create({ data: { ...p, supplier: "Fornecedor Exemplo Dental", manufacturer: "Fabricante Exemplo", unitId: arcos.id } });
  await prisma.stockMovement.create({ data: { productName: "Resina Composta Exemplo", kind: "Entrada", quantity: 20, reason: "Compra", unitId: arcos.id } });
  for (const d of [
    { title: "Atestado - Maria Silva Exemplo", kind: "Atestado", content: "Atestado de comparecimento de exemplo." },
    { title: "Receita - João Santos Exemplo", kind: "Receita", content: "Receita de exemplo." },
    { title: "Contrato Franqueado Exemplo", kind: "Contrato", content: "Contrato de exemplo." },
  ]) await prisma.document.create({ data: { ...d, clientId: clientRecs[0].id } });
  await prisma.documentTemplate.create({ data: { name: "Modelo de Atestado", kind: "Atestado", content: "Atesto para os devidos fins..." } });
  await prisma.documentTemplate.create({ data: { name: "Modelo de Receita", kind: "Receita", content: "Receita..." } });
  // NPS seed — Arcos Dez/2026, valores do inventário
  const survey = await prisma.npsSurvey.create({ data: { campaign: "Campanha de NPS - Automática", unitId: arcos.id, month: 12, year: 2026, opinions: 21, emailShots: 18, smsShots: 0, whatsappShots: 92, crcCalls: 4, detractors: 4, neutrals: 3, promoters: 14, nps: 48 } });
  const npsExamples = [
    { participantName: "Cliente Exemplo 1", score: 10, comment: "Atendimento excelente, equipe muito atenciosa.", origin: "WHATS", category: "P_APROVADOS", treatment: "CLINICA_GERAL", motive: "Dentista (empatia, qualidade técnica, faltas)" },
    { participantName: "Cliente Exemplo 2", score: 9, comment: "Muito bom, recomendo.", origin: "EMAIL", category: "P_CONCLUIDOS", treatment: "ORTODONTIA", motive: "Gerente / Recepção (empatia, eficiencia profissional)" },
    { participantName: "Cliente Exemplo 3", score: 5, comment: "Atraso no atendimento.", origin: "CALL", category: "P_ORCADOS", treatment: "PROTESE", motive: "Atraso ou pontualidade do dentista" },
    { participantName: "Cliente Exemplo 4", score: 10, comment: "Ótima estrutura.", origin: "WHATS", category: "P_APROVADOS", treatment: "IMPLANTODONTIA", motive: "Estrutura e equipamentos" },
    { participantName: "Cliente Exemplo 5", score: 8, comment: "Bom atendimento.", origin: "APP", category: "P_SEM_TRATAMENTO", treatment: "SEM_TRATAMENTO", motive: "Motivo não selecionado" },
  ];
  for (const r of npsExamples) await prisma.npsResponse.create({ data: { ...r, surveyId: survey.id, date: new Date("2026-12-04T10:00:00") } });
  // BI seed — grupos e metas do inventário
  const bi: Array<[string, string, number, number?, number?, number?]> = [
    ["Ticket Medio Orçado", "Inicial", 4200, 0, 0, 0],
    ["R$ Orçados Total", "Inicial", 34000, 18250.25, 26320.9, 43350.68],
    ["n. Cadastrados 30D", "Inicial", 25, 19, 31, 49],
    ["R$ Efetivacao Total", "Inicial", 21000, 3000, 8000, 16500],
    ["R$ Efetivacao Total - Radiologia", "Inicial", 14000, 0, 0, 0],
    ["Ticket Medio Efetivado", "Inicial", 400, 700, 1000, 2000],
    ["Ticket Médio Efetivado (Pac Cadastrados)", "Inicial", 400, 0, 0, 0],
    ["Ticket Médio Efet. ORTO (Pac Cadastrados)", "Inicial", 2000, 0, 0, 0],
    ["R$ Efetivacao de Implante", "Efet. Trat.", 7500, 0, 0, 0],
    ["R$ Efetivacao C.G", "Efet. Trat.", 2419.35, 0, 0, 0],
    ["R$ Efet. de Protese", "Efet. Trat.", 6000, 0, 0, 0],
    ["R$ Efetivacao de Orto", "Efet. Trat.", 35000, 0, 0, 0],
    ["% Caixa / Caixa Med.", "Caixa", 110, 0, 0, 0],
    ["R$ Caixa Total", "Caixa", 0, 0, 0, 0],
    ["NPS GERAL", "% Satisfação", 78, 80, 90, 100],
    ["% Email Valido", "Cadastros", 65, 0, 35.41, 100],
    ["% Ag. Ociosa", "Agenda", 10, 0, 0, 0],
    ["% sem Carta 240 D", "Outros", 25, 0, 0, 0],
  ];
  const agendPct = ["% Ag. Ociosa", "% Ag. Ociosa Orto", "% Ag. Ficha Rapida", "% Ag. Ficha Rapida (Com Atraso)", "% Ag. Ficha Rapida Atraso", "% Ag. Ficha Rapida < 15 min", "% Ag. Ficha Rapida C/ Acao", "% Ag. Ficha Rapida s/ Acao", "% Ag. < 15 min", "% Ag. < 15 min Orça.", "% Ag. Orc. +7D", "% Ag. Presenca", "% Ag. Presenca C.G.", "% Ag. Presenca Implante", "% Ag. Presenca Protese", "% Ag. Presenca Orto", "Agendamento s/ acao", "% Ag. Ociosa (Atraso)", "% Ag. Ociosa (Pontual)", "% Ag. Ociosa Implante", "% Ag. Oc. D. Orto", "% Ag. Oc. D. Prot.", "% Ag. Oc. D. Implante", "% Ag. Oc. D. C.G.", "% Ag. Ret. Pres.", "% Ag. Ret. Falt. (Atraso)", "% Ag. Ret. Orto. Pres.", "% Ag. Ret. Orto Falt. (Atraso)", "% Ag. Ret. C.G. Pres.", "% Ag. Ret. C.G. Falt. (Atraso)", "% Ag. Ret. Proto. Pres.", "% Ag. Ret. Prot. Falt. (Atraso)"];
  for (const name of agendPct) {
    if (!bi.some((b) => b[0] === name)) bi.push([name, "Agendamentos (%)", 0, 0, 0, 0]);
  }
  for (const [name, group, goal, p25, p50, p75] of bi) {
    const slug = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    const ind = await prisma.biIndicator.upsert({ where: { slug }, update: { goal, p25: p25 ?? 0, p50: p50 ?? 0, p75: p75 ?? 0 }, create: { name, slug, groupName: group, goal, p25: p25 ?? 0, p50: p50 ?? 0, p75: p75 ?? 0 } });
    for (const u of Object.values(units)) await prisma.biIndicatorValue.create({ data: { indicatorId: ind.id, unitId: u.id, month: 12, year: 2026, value: goal * 0.85 } });
  }
  // PdV seed
  const pdv = [
    { time: "08:00", patientName: "Paciente Exemplo Manhã 1", professionalName: "Dra. Ana Paula Exemplo", origin: "Normal", specialty: "Clínica Geral", period: "Manhã", clinicStatus: "Concluido", anamnesisStatus: "Concluido", indicationsDone: 0, indicationsTotal: 7, q1Status: "Pendente" },
    { time: "09:30", patientName: "Paciente Exemplo Manhã 2", professionalName: "Dr. Carlos Henrique Exemplo", origin: "Indicação", specialty: "Ortodontia", period: "Manhã", clinicStatus: "Pendente", anamnesisStatus: "Pendente", indicationsDone: 2, indicationsTotal: 7, q1Status: "Concluido" },
    { time: "14:00", patientName: "Paciente Exemplo Tarde 1", professionalName: "Dra. Mariana Lopes Exemplo", origin: "Normal", specialty: "Implante", period: "Tarde", clinicStatus: "Concluido", anamnesisStatus: "Concluido", indicationsDone: 1, indicationsTotal: 5, q1Status: "Concluido" },
    { time: "15:30", patientName: "Paciente Exemplo Tarde 2", professionalName: "Dr. Pedro Almeida Exemplo", origin: "Normal", specialty: "Prótese", period: "Tarde", clinicStatus: "Faltou", anamnesisStatus: "Pendente", indicationsDone: 0, indicationsTotal: 4, q1Status: "Pendente" },
  ];
  for (const p of pdv) await prisma.pdvAttendance.create({ data: { ...p, date: new Date("2026-12-07T00:00:00"), unitId: arcos.id } });
  await prisma.digitalSignature.create({ data: { documentTitle: "Contrato de Tratamento - Maria Silva Exemplo", signerName: "Maria Silva Exemplo", status: "Pendente" } });
  await prisma.messageTemplate.create({ data: { name: "Lembrete de consulta", content: "Olá! Lembramos sua consulta amanhã às {hora}.", context: "Agenda" } });
  await prisma.smsCampaign.create({ data: { name: "Campanha Dezembro 2026", message: "Promoção de avaliação gratuita em dezembro!", status: "Ativa" } });
  await prisma.invoice.create({ data: { number: "000001", clientName: "Maria Silva Exemplo", total: 1250, status: "Emitida", isBeta: true } });
  // Boletos de exemplo para o Dashboard Financeiro (3 parcelas canceladas, estrutura do levantamento)
  const boletos = [
    { number: "BOL-001", clientName: "Cliente Exemplo", total: 123.68, installment: "1/3", dueDate: "2026-11-10", billing: "Dentalvidas" },
    { number: "BOL-002", clientName: "Cliente Exemplo", total: 123.66, installment: "2/3", dueDate: "2026-12-10", billing: "Dentalvidas" },
    { number: "BOL-003", clientName: "Cliente Exemplo", total: 123.66, installment: "3/3", dueDate: "2027-01-10", billing: "Dentalvidas" },
  ];
  for (const b of boletos) await prisma.invoice.create({ data: { number: b.number, clientName: b.clientName, total: b.total, status: "Cancelado", isBeta: false, installment: b.installment, dueDate: new Date(`${b.dueDate}T00:00:00`), billing: b.billing } });
  console.log("Seed concluído: gestao / Admin@123, 4 unidades, clientes, agenda, financeiro, NPS, BI e PdV.");
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
