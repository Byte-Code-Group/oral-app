// Cria uma segunda empresa (unidade) com conta própria e dados fictícios
// realistas, para testar o sistema gerenciando outra empresa sem tocar nos
// dados reais. Tudo nasce escopado na nova unidade (unitId) e nos blocos
// certos do Financeiro (sourceBlock); catálogos globais (procedimentos,
// especialidades, convênios, indicadores) são reusados, não duplicados.
//
// Idempotente: rodar de novo não duplica empresa, conta nem dados — detecta
// o que já existe pela chave natural de cada registro e completa só o que
// falta. A senha de uma conta já existente NUNCA é resetada.
//
// Uso:
//   node scripts/criar-empresa-teste.mjs [--empresa "Clínica Teste"]
//        [--usuario teste] [--senha "..."] [--cidade "Divinópolis"]
// Ou pelas variáveis EMPRESA_TESTE_NOME / EMPRESA_TESTE_USUARIO /
// EMPRESA_TESTE_SENHA / EMPRESA_TESTE_CIDADE.
// Sem --senha, gera uma senha aleatória e imprime uma única vez no final,
// junto com empresa e usuário, para anotar. A conta é administradora
// (perfil "Administrador") e vinculada à nova unidade.
//
// Em produção (dentro do container):
//   docker exec <container> node scripts/criar-empresa-teste.mjs
// Requer DATABASE_URL no ambiente (a mesma do app) e o Prisma Client gerado.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";

const prisma = new PrismaClient();

// ---------- parâmetros ----------
function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const EMPRESA = argValue("--empresa") || process.env.EMPRESA_TESTE_NOME || "Clínica Teste";
const USUARIO = (argValue("--usuario") || process.env.EMPRESA_TESTE_USUARIO || "teste").toLowerCase();
const SENHA_INFORMADA = argValue("--senha") || process.env.EMPRESA_TESTE_SENHA || null;
const CIDADE = argValue("--cidade") || process.env.EMPRESA_TESTE_CIDADE || "Divinópolis";

function gerarSenha() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(14);
  let s = "";
  for (const b of bytes) s += chars[b % chars.length];
  return s + "@7"; // garante símbolo e número, sem ambiguidade visual
}

// ---------- gerador determinístico (mesma massa a cada execução) ----------
function hashSeed(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
let rngState = hashSeed(EMPRESA + "|" + USUARIO);
function rnd() { // mulberry32
  rngState |= 0; rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/**
 * Reseed por seção: a massa gerada de cada seção é sempre a mesma,
 * independente do que já existe no banco. Sem isso, na reexecução os
 * registros existentes não consomem números do gerador, a sequência muda
 * e as chaves naturais deixam de bater (duplicaria dados).
 * Regra da casa: nenhum rnd() dentro do closure de criação do ensure —
 * monte o objeto completo antes.
 */
function reseed(section) { rngState = hashSeed(EMPRESA + "|" + section); }
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const int = (min, max) => min + Math.floor(rnd() * (max - min + 1));
const money = (min, max) => Math.round((min + rnd() * (max - min)) * 100) / 100;

// Datas relativas à âncora (dia da criação da empresa), ao meio-dia local
// (sem virar o dia por fuso). Ancorar na criação — e não em "hoje" — é o
// que faz a reexecução em outro dia gerar exatamente as mesmas datas e
// não duplicar agenda/financeiro. Na primeira execução, âncora = hoje.
let ANCHOR = new Date();
function relDate(offsetDays, hour = 12) {
  const d = new Date(ANCHOR);
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d;
}
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");

const counts = {};
function bump(key, created) {
  counts[key] ??= { criados: 0, existentes: 0 };
  counts[key][created ? "criados" : "existentes"]++;
}
/** Cria se não existir (pela chave natural); devolve o registro. */
async function ensure(key, find, create) {
  const existing = await find();
  if (existing) { bump(key, false); return existing; }
  const rec = await create();
  bump(key, true);
  return rec;
}

async function main() {
  // ---------- empresa (unidade) ----------
  const unit = await ensure("empresa",
    () => prisma.unit.findUnique({ where: { name: EMPRESA } }),
    () => prisma.unit.create({ data: { name: EMPRESA, city: CIDADE } }));
  const unitId = unit.id;
  ANCHOR = unit.createdAt;

  // ---------- conta administradora ----------
  const profile = await prisma.userProfile.upsert({
    where: { name: "Administrador" },
    update: {},
    create: { name: "Administrador", permissions: "todos" },
  });
  let user = await prisma.user.findUnique({ where: { username: USUARIO } });
  let senhaGerada = null;
  if (!user) {
    senhaGerada = SENHA_INFORMADA || gerarSenha();
    user = await prisma.user.create({
      data: {
        username: USUARIO,
        passwordHash: await bcrypt.hash(senhaGerada, 10),
        displayName: `Gestão ${EMPRESA}`,
        company: EMPRESA,
        email: `${USUARIO}@teste.exemplo.com.br`,
        profileId: profile.id,
      },
    });
    bump("conta", true);
  } else {
    // Conta já existe: não reseta senha; só garante perfil admin e empresa.
    user = await prisma.user.update({
      where: { id: user.id },
      data: { profileId: profile.id, company: EMPRESA },
    });
    bump("conta", false);
  }
  await prisma.userUnit.upsert({
    where: { userId_unitId: { userId: user.id, unitId } },
    update: {},
    create: { userId: user.id, unitId },
  });

  // ---------- catálogos globais reusados ----------
  const specialties = await prisma.specialty.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  const specByName = new Map(specialties.map((s) => [s.name, s.id]));
  const procedures = await prisma.procedure.findMany({
    where: { disabled: false, price: { gt: 0 } },
    orderBy: { name: "asc" },
    take: 400,
    select: { name: true, price: true },
  });
  const procNames = procedures.length
    ? procedures.map((p) => p.name)
    : ["Avaliação Clínica", "Limpeza e Profilaxia", "Restauração", "Manutenção Ortodôntica"];
  const agreements = await prisma.agreement.findMany({
    where: { status: "Ativo" },
    orderBy: { name: "asc" },
    take: 80,
    select: { name: true },
  });
  const agreementNames = ["Particular", ...agreements.map((a) => a.name).filter((n) => n !== "Particular").slice(0, 7)];

  // ---------- cadeiras ----------
  const chairNames = ["1º Consultório", "2º Consultório", "3º Consultório"];
  for (const name of chairNames) {
    await ensure("cadeiras",
      () => prisma.chair.findFirst({ where: { name, unitId } }),
      () => prisma.chair.create({
        data: { name, unitId, schedule: "Seg–Sex 08:00–12:00 e 13:00–19:00; Sáb 08:00–12:00; Dom fechado" },
      }));
  }

  // ---------- profissionais ----------
  const prosDef = [
    { name: "Dra. Marina Duarte", username: "teste.marina.duarte", cro: "MG-054321", spec: "Clínica Geral", chair: "1º Consultório" },
    { name: "Dr. Felipe Andrade", username: "teste.felipe.andrade", cro: "MG-061208", spec: "Ortodontia", chair: "2º Consultório" },
    { name: "Dra. Camila Nogueira", username: "teste.camila.nogueira", cro: "MG-047755", spec: "Implantodontia", chair: "3º Consultório" },
    { name: "Dr. Rafael Quintela", username: "teste.rafael.quintela", cro: "MG-069140", spec: "Prótese", chair: "1º Consultório" },
  ];
  const pros = [];
  for (const p of prosDef) {
    const specialtyId = specByName.get(p.spec) ?? specialties[0]?.id ?? null;
    const existed = await prisma.professional.findUnique({ where: { username: p.username }, select: { id: true } });
    const rec = await prisma.professional.upsert({
      where: { username: p.username },
      update: { name: p.name, cro: p.cro, specialtyId, unitId, chair: p.chair },
      create: { name: p.name, username: p.username, cro: p.cro, specialtyId, unitId, chair: p.chair },
    });
    bump("profissionais", !existed);
    pros.push({ ...rec, specName: p.spec });
  }

  // ---------- clientes ----------
  const firstNames = ["Ana", "Bruno", "Carla", "Diego", "Eduarda", "Fábio", "Gabriela", "Henrique", "Isabela", "Jorge", "Karina", "Leonardo", "Marta", "Nicolas", "Olívia", "Paulo", "Renata", "Samuel", "Tatiane", "Vinícius"];
  const lastNames = ["Almeida", "Barbosa", "Cardoso", "Dias", "Esteves", "Farias", "Gomes", "Harada", "Ignácio", "Jardim", "Klein", "Lacerda", "Moraes", "Nascimento", "Otoni", "Peixoto", "Queiroz", "Ribeiro", "Sales", "Tavares"];
  const streets = ["Rua das Flores", "Av. Central", "Rua do Comércio", "Rua Sete de Setembro", "Av. Brasil", "Rua Padre Anchieta", "Rua dos Ipês", "Av. Paulista"];
  const districts = ["Centro", "Jardim América", "São José", "Vila Nova", "Santa Clara", "Boa Vista"];
  const origins = ["Indicação", "Google", "Instagram", "Normal", "Facebook", "Passou na porta"];
  reseed("clientes");
  const clients = [];
  for (let i = 0; i < 40; i++) {
    const first = firstNames[i % firstNames.length];
    const last = lastNames[(i * 7 + 3) % lastNames.length];
    const name = `${first} ${last}`;
    const email = `${slug(name)}.${i + 1}@teste.exemplo.com.br`;
    const cpf = `${String(100 + i).padStart(3, "0")}.${String(200 + i * 3).padStart(3, "0")}.${String(300 + i * 7).padStart(3, "0")}-${String(10 + (i % 89))}`;
    const createdOffset = i < 9 ? -int(0, 20) : -int(25, 120); // alguns novos no mês
    const data = {
      name, lastName: last, cpfCnpj: cpf,
      birthDate: new Date(1965 + int(0, 45), int(0, 11), int(1, 28)),
      phone: `(37) 9${String(8000 + i * 37).slice(0, 4)}-${String(1000 + i * 53).slice(0, 4)}`,
      email,
      address: pick(streets),
      number: String(int(45, 1890)),
      district: pick(districts),
      cep: "35500-000",
      uf: "MG",
      city: CIDADE,
      agreement: i % 3 === 0 ? pick(agreementNames) : "Particular",
      origin: pick(origins),
      gender: i % 2 === 0 ? "Feminino" : "Masculino",
      nationality: "Brasileira",
      unitId,
      createdAt: relDate(createdOffset, 10),
    };
    const rec = await ensure("clientes",
      () => prisma.client.findFirst({ where: { email, unitId } }),
      () => prisma.client.create({ data }));
    clients.push(rec);
  }

  // ---------- agenda: últimos 30 dias, hoje e próximos 7 ----------
  const pastStatuses = ["Atendido", "Atendido", "Atendido", "Atendido", "Atendido/Não Confirmado", "Falta", "Remarcado"];
  const todayStatuses = ["Atendido", "Em Atendimento", "Sala de Espera", "Confirmado", "Agendado", "Confirmado", "Avaliação", "Manutenção Ortodôntica"];
  const futureStatuses = ["Agendado", "Confirmado", "Agendado", "Confirmado", "Retorno", "Avaliação", "Manutenção Ortodôntica"];
  const times = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00"];
  reseed("agendamentos");
  let apptSeq = 0;
  async function addAppointment(offset, time, status) {
    const pro = pros[apptSeq % pros.length];
    const client = clients[(apptSeq * 11 + 5) % clients.length];
    const date = relDate(offset);
    const data = {
      date, time,
      clientId: client.id, professionalId: pro.id,
      specialty: pro.specName,
      procedureName: pick(procNames),
      durationMin: pick([30, 30, 45, 60]),
      status, unitId,
    };
    apptSeq++;
    await ensure("agendamentos",
      () => prisma.appointment.findFirst({ where: { unitId, date, time, professionalId: pro.id } }),
      () => prisma.appointment.create({ data }));
  }
  for (let offset = -30; offset <= 7; offset++) {
    const dow = relDate(offset).getDay();
    if (offset === 0) {
      // Hoje sempre cheio, qualquer dia da semana: agenda viva ao logar.
      const todayTimes = ["08:00", "08:30", "09:00", "10:00", "11:00", "13:30", "14:30", "15:30", "16:30", "17:30"];
      for (let i = 0; i < todayTimes.length; i++) await addAppointment(0, todayTimes[i], todayStatuses[i % todayStatuses.length]);
      continue;
    }
    if (dow === 0) continue; // domingo fechado
    const perDay = dow === 6 ? 2 : int(2, 4); // sábado só de manhã
    const dayTimes = [...times].sort(() => rnd() - 0.5).slice(0, perDay).sort();
    for (const time of dayTimes) {
      if (dow === 6 && time > "12:00") continue;
      const status = offset < 0 ? pick(pastStatuses) : pick(futureStatuses);
      await addAppointment(offset, time, status);
    }
  }
  // Um bloqueio de agenda na semana que vem.
  await addAppointment(3, "12:00", "Bloqueio");

  // ---------- contas financeiras da empresa ----------
  for (const acc of [
    { name: "Caixa Geral", kind: "Conta" },
    { name: "Banco Teste — Ag. 0001", kind: "Conta Bancária", bank: "Banco Teste", agency: "0001", accountNumber: "00000-1" },
    { name: "Cartão de Crédito", kind: "Conta" },
  ]) {
    await ensure("contasFinanceiras",
      () => prisma.financialAccount.findFirst({ where: { name: acc.name, unitId } }),
      () => prisma.financialAccount.create({ data: { ...acc, unitId } }));
  }

  // ---------- transações: receitas e despesas do mês e do anterior ----------
  reseed("transacoes");
  const txDefs = [];
  for (let i = 0; i < 16; i++) {
    const client = clients[(i * 3 + 1) % clients.length];
    txDefs.push({
      kind: "Receita", status: "Pago", sourceBlock: "vendas-pag-todos",
      description: `Recebimento tratamento - ${client.name}`,
      payerPayee: client.name, amount: money(180, 2400), offset: -int(0, 27),
    });
  }
  for (let i = 0; i < 6; i++) {
    const client = clients[(i * 5 + 2) % clients.length];
    txDefs.push({
      kind: "Receita", status: "Pago", sourceBlock: "vendas-pag-todos",
      description: `Recebimento tratamento - ${client.name}`,
      payerPayee: client.name, amount: money(180, 1800), offset: -int(31, 55),
    });
  }
  txDefs.push(
    { kind: "Receita", status: "Pendente", sourceBlock: "vendas-pag-todos", description: `Recebimento prótese - ${clients[4].name}`, payerPayee: clients[4].name, amount: 1650, offset: 6 },
    { kind: "Receita", status: "Pago", sourceBlock: "cartao-fidelidade", description: "Recarga cartão fidelidade", payerPayee: clients[7].name, amount: 300, offset: -4 },
    { kind: "Receita", status: "Pago", sourceBlock: "recebimento-mensalidade-dentalvidas", description: "Mensalidade plano - lote do mês", payerPayee: "Plano Odontológico Teste", amount: 2840, offset: -6 },
    { kind: "Despesa", status: "Pago", sourceBlock: "vendas-pag-todos", description: "Aluguel", payerPayee: "Imobiliária Teste", amount: 3400, offset: -9 },
    { kind: "Despesa", status: "Pago", sourceBlock: "vendas-pag-todos", description: "Energia Elétrica", payerPayee: "Concessionária Teste", amount: 612.4, offset: -12 },
    { kind: "Despesa", status: "Pago", sourceBlock: "vendas-pag-todos", description: "Internet", payerPayee: "Provedor Teste", amount: 199.9, offset: -8 },
    { kind: "Despesa", status: "Pago", sourceBlock: "vendas-pag-todos", description: "Gastos com Dental Geral - Luvas", payerPayee: "Dental Teste Distribuidora", amount: 438, offset: -5 },
    { kind: "Despesa", status: "Pendente", sourceBlock: "vendas-pag-todos", description: "Gastos com Dental Ortodontia", payerPayee: "Dental Teste Distribuidora", amount: 927.5, offset: 8 },
    { kind: "Despesa", status: "Pago", sourceBlock: "pagamento-premiacao", description: `Premiação mensal - ${pros[0].name}`, payerPayee: pros[0].name, amount: 750, offset: -3 },
    { kind: "Despesa", status: "Pendente", sourceBlock: "painel-comissoes", description: `Comissão - ${pros[1].name}`, payerPayee: pros[1].name, amount: 1180, offset: 5 },
    { kind: "Despesa", status: "Pago", sourceBlock: "vendas-pag-todos", description: "Salário - Recepcionistas, TSBs, ASBs e Auxiliares (Fixas)", payerPayee: "Equipe Teste", amount: 6800, offset: -2 },
    { kind: "Despesa", status: "Pago", sourceBlock: "vendas-pag-todos", description: "Contabilidade", payerPayee: "Contábil Teste", amount: 850, offset: -10 },
  );
  for (const t of txDefs) {
    const dueDate = relDate(t.offset);
    await ensure("transacoes",
      () => prisma.financialTransaction.findFirst({
        where: { unitId, description: t.description, amount: t.amount, dueDate, sourceBlock: t.sourceBlock },
      }),
      () => prisma.financialTransaction.create({
        data: {
          kind: t.kind, description: t.description, amount: t.amount,
          payerPayee: t.payerPayee, status: t.status,
          dueDate, paidDate: t.status === "Pago" ? dueDate : null,
          sourceBlock: t.sourceBlock, unitId,
        },
      }));
  }

  // ---------- parcelas nos blocos certos do Financeiro ----------
  reseed("parcelas");
  const instDefs = [];
  for (let i = 0; i < 10; i++) {
    const client = clients[(i * 4 + 3) % clients.length];
    const total = money(600, 3600);
    const state = i % 3; // 0 paga, 1 a vencer, 2 vencida
    instDefs.push({
      description: `Parcela tratamento ${i + 1}/6 - ${client.name}`,
      clientName: client.name, kind: "Receber", sourceBlock: "cobrancas",
      totalValue: total,
      remainingValue: state === 0 ? 0 : Math.round(total * 0.6 * 100) / 100,
      status: state === 0 ? "Pago" : state === 1 ? "Pendente" : "Vencido",
      offset: state === 0 ? -int(2, 20) : state === 1 ? int(2, 25) : -int(3, 28),
    });
  }
  instDefs.push(
    { description: `Parcela plano - ${clients[6].name}`, clientName: clients[6].name, kind: "Receber", sourceBlock: "cobrancas-dentalvidas", totalValue: 890, remainingValue: 890, status: "Pendente", offset: 9 },
    { description: `Parcela plano - ${clients[9].name}`, clientName: clients[9].name, kind: "Receber", sourceBlock: "cobrancas-dentalvidas", totalValue: 890, remainingValue: 445, status: "Vencido", offset: -11 },
    { description: `Mensalidade recorrente - ${clients[12].name}`, clientName: clients[12].name, kind: "Receber", sourceBlock: "cobrancas-recorrencia", totalValue: 149.9, remainingValue: 149.9, status: "Pendente", offset: 4 },
    { description: `Mensalidade recorrente - ${clients[15].name}`, clientName: clients[15].name, kind: "Receber", sourceBlock: "cobrancas-recorrencia", totalValue: 149.9, remainingValue: 0, status: "Pago", offset: -7 },
    { description: `Saldo em conta - ${clients[18].name}`, clientName: clients[18].name, kind: "Receber", sourceBlock: "conta-corrente-cliente", totalValue: 420, remainingValue: 420, status: "Pendente", offset: 14 },
    { description: `Crédito do cliente - ${clients[21].name}`, clientName: clients[21].name, kind: "Receber", sourceBlock: "conta-corrente-credito-cliente", totalValue: 260, remainingValue: 260, status: "Pendente", offset: 20 },
    { description: `Mensalidade contrato - ${clients[24].name}`, clientName: clients[24].name, kind: "Receber", sourceBlock: "mensalidade-contrato-oralvidas", totalValue: 199.9, remainingValue: 199.9, status: "Pendente", offset: 7 },
    { description: `Repasse prestador - ${pros[2].name}`, supplierName: pros[2].name, kind: "Pagar", sourceBlock: "conta-corrente-prestador", totalValue: 2100, remainingValue: 2100, status: "Pendente", offset: 10 },
    { description: "Parcela fornecedor - Material odontológico", supplierName: "Dental Teste Distribuidora", kind: "Pagar", sourceBlock: "cobrancas", totalValue: 1740, remainingValue: 870, status: "Pendente", offset: 12 },
    { description: "Parcela equipamento - Autoclave", supplierName: "Equipamentos Teste", kind: "Pagar", sourceBlock: "cobrancas", totalValue: 5900, remainingValue: 2950, status: "Vencido", offset: -6 },
  );
  for (const p of instDefs) {
    const dueDate = relDate(p.offset);
    await ensure("parcelas",
      () => prisma.installment.findFirst({
        where: { unitId, description: p.description, totalValue: p.totalValue, dueDate, sourceBlock: p.sourceBlock },
      }),
      () => prisma.installment.create({
        data: {
          description: p.description, totalValue: p.totalValue, remainingValue: p.remainingValue,
          dueDate, status: p.status, clientName: p.clientName ?? null,
          supplierName: p.supplierName ?? null, kind: p.kind,
          sourceBlock: p.sourceBlock, unitId,
        },
      }));
  }

  // ---------- boletos (Dashboard Financeiro) ----------
  reseed("boletos");
  const boletoStates = [
    ...Array(6).fill("Pago"), ...Array(5).fill("Pendente"),
    ...Array(2).fill("Vencido"), "Cancelado",
  ];
  for (let i = 0; i < boletoStates.length; i++) {
    const client = clients[(i * 6 + 2) % clients.length];
    const number = `TST-${String(i + 1).padStart(4, "0")}`;
    const status = boletoStates[i];
    const dueOffset = status === "Pago" ? -int(1, 25) : status === "Vencido" ? -int(4, 20) : int(2, 28);
    const data = {
      number, clientName: client.name, total: money(149, 980),
      status, isBeta: false, installment: `${(i % 3) + 1}/3`,
      dueDate: relDate(dueOffset),
      paidDate: status === "Pago" ? relDate(dueOffset) : null,
      billing: "Banco Teste", unitId,
      createdAt: relDate(-int(1, 28), 9),
    };
    await ensure("boletos",
      () => prisma.invoice.findFirst({ where: { number, unitId } }),
      () => prisma.invoice.create({ data }));
  }

  // ---------- leads da captação ----------
  reseed("leads");
  const leadStatuses = ["Novo", "Novo", "Em atendimento", "Em atendimento", "Agendado", "Convertido", "Perdido"];
  const interests = ["Ortodontia", "Implante", "Clareamento", "Prótese", "Limpeza", "Avaliação", "Harmonização"];
  for (let i = 0; i < 18; i++) {
    const name = `${firstNames[(i * 3 + 1) % firstNames.length]} ${lastNames[(i * 5 + 8) % lastNames.length]}`;
    const phone = `(37) 9${String(7000 + i * 41).slice(0, 4)}-${String(2000 + i * 61).slice(0, 4)}`;
    const data = {
      name, phone, origin: pick(origins), interest: pick(interests),
      status: leadStatuses[i % leadStatuses.length],
      notes: i % 4 === 0 ? "Pediu retorno no WhatsApp." : null,
      unitId, createdAt: relDate(i < 10 ? -int(0, 20) : -int(25, 60), 11),
    };
    await ensure("leads",
      () => prisma.lead.findFirst({ where: { phone, unitId } }),
      () => prisma.lead.create({ data }));
  }

  // ---------- estoque ----------
  await ensure("secoesEstoque",
    () => prisma.stockSection.findFirst({ where: { code: "SEC-T01", unitId } }),
    () => prisma.stockSection.create({ data: { code: "SEC-T01", name: "Almoxarifado Teste", unitId } }));
  const products = [
    ["Resina Composta A2", "Material", 38, 10, 89.9],
    ["Resina Composta A3", "Material", 6, 10, 89.9],
    ["Luva Descartável (caixa)", "Descartável", 24, 10, 45],
    ["Máscara Cirúrgica (caixa)", "Descartável", 4, 8, 32.9],
    ["Anestésico Lidocaína 2%", "Medicamento", 52, 15, 8.75],
    ["Fio de Sutura 4-0", "Material", 18, 6, 21.4],
    ["Bracket Metálico (kit)", "Ortodontia", 12, 4, 145],
    ["Arco Ortodôntico NiTi", "Ortodontia", 30, 10, 18.9],
    ["Implante Cone Morse 4.1", "Implantodontia", 9, 3, 420],
    ["Álcool 70% (litro)", "Descartável", 15, 6, 9.8],
    ["Gaze Estéril (pacote)", "Descartável", 60, 20, 12.5],
    ["Cimento de Ionômero de Vidro", "Material", 7, 5, 96],
  ];
  for (let i = 0; i < products.length; i++) {
    const [name, category, quantity, minStock, price] = products[i];
    const code = `TST-${String(i + 1).padStart(3, "0")}`;
    await ensure("produtosEstoque",
      () => prisma.stockProduct.findFirst({ where: { code, unitId } }),
      () => prisma.stockProduct.create({
        data: { code, name, category, quantity, minStock, price, supplier: "Dental Teste Distribuidora", manufacturer: "Fabricante Teste", unitId },
      }));
  }
  reseed("movimentacoes");
  const movements = [];
  for (let i = 0; i < 13; i++) {
    movements.push({
      productName: products[i % products.length][0],
      kind: i % 3 === 2 ? "Saída" : "Entrada",
      quantity: int(2, 24),
      reason: i % 3 === 2 ? `Consumo clínico - lote ${i + 1}` : `Compra fornecedor - nota ${1000 + i}`,
      sourceBlock: "ajustes-programados",
    });
  }
  for (let i = 0; i < 3; i++) {
    movements.push({
      productName: products[(i * 4 + 1) % products.length][0],
      kind: "Entrada", quantity: int(5, 20),
      reason: `Entrada por XML - NF-e ${7000 + i}`,
      sourceBlock: "entrada-xml",
    });
  }
  for (const m of movements) {
    await ensure("movimentacoesEstoque",
      () => prisma.stockMovement.findFirst({
        where: { unitId, productName: m.productName, kind: m.kind, quantity: m.quantity, reason: m.reason },
      }),
      () => prisma.stockMovement.create({ data: { ...m, unitId } }));
  }

  // ---------- documentos ----------
  const docDefs = [
    ["Atestado", "Atestado de comparecimento"],
    ["Atestado", "Atestado de repouso"],
    ["Receita", "Receita - analgésico"],
    ["Receita", "Receita - antibiótico"],
    ["Contrato", "Contrato de tratamento ortodôntico"],
    ["Contrato", "Contrato de implante"],
    ["Anexo", "Radiografia panorâmica anexada"],
    ["Anexo", "Termo de consentimento assinado"],
    ["Atestado", "Declaração de acompanhamento"],
    ["Contrato", "Contrato de prótese"],
  ];
  for (let i = 0; i < docDefs.length; i++) {
    const [kind, label] = docDefs[i];
    const client = clients[(i * 4 + 6) % clients.length];
    const title = `${label} - ${client.name}`;
    await ensure("documentos",
      () => prisma.document.findFirst({ where: { title, unitId } }),
      () => prisma.document.create({
        data: {
          title, kind, clientId: client.id, unitId,
          content: `Documento de teste gerado para a empresa ${EMPRESA}.`,
          status: "Ativo",
        },
      }));
  }

  // ---------- NPS: mês atual e anterior, com respostas ----------
  const now = ANCHOR;
  async function npsSurvey(monthOffset, opinions, promoters, neutrals, detractors) {
    const d = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const month = d.getMonth() + 1;
    const year = d.getFullYear();
    const campaign = `Campanha de NPS - ${EMPRESA}`;
    const nps = Math.round(((promoters - detractors) / opinions) * 100);
    const survey = await ensure("campanhasNps",
      () => prisma.npsSurvey.findFirst({ where: { unitId, month, year, campaign } }),
      () => prisma.npsSurvey.create({
        data: {
          campaign, unitId, month, year, opinions,
          emailShots: opinions * 2, smsShots: 12, whatsappShots: opinions * 4,
          crcCalls: 6, detractors, neutrals, promoters, nps,
        },
      }));
    return survey;
  }
  const surveyNow = await npsSurvey(0, 34, 24, 6, 4);
  await npsSurvey(-1, 28, 18, 6, 4);
  const npsComments = [
    [10, "Atendimento excelente, equipe muito atenciosa.", "WHATS"],
    [10, "Clínica linda e pontual. Recomendo!", "WHATS"],
    [9, "Muito bom, só o estacionamento é apertado.", "EMAIL"],
    [10, "A Dra. explicou tudo com calma.", "APP"],
    [8, "Bom atendimento, preço justo.", "WHATS"],
    [9, "Voltei para a manutenção e foi rápido.", "EMAIL"],
    [10, "Melhor limpeza que já fiz.", "WHATS"],
    [7, "Atrasou uns 15 minutos, mas resolveu.", "CALL"],
    [10, "Equipe nota dez.", "APP"],
    [9, "Ambiente limpo e organizado.", "WHATS"],
    [6, "Achei o orçamento alto.", "EMAIL"],
    [10, "Indiquei para minha irmã.", "WHATS"],
  ];
  reseed("nps");
  for (let i = 0; i < npsComments.length; i++) {
    const [score, comment, origin] = npsComments[i];
    const client = clients[(i * 3 + 8) % clients.length];
    const data = {
      surveyId: surveyNow.id, participantName: client.name, score, comment, origin,
      category: score >= 9 ? "P_APROVADOS" : score >= 7 ? "P_CONCLUIDOS" : "P_ORCADOS",
      treatment: pick(["CLINICA_GERAL", "ORTODONTIA", "IMPLANTODONTIA", "PROTESE"]),
      motive: score >= 9 ? "Dentista (empatia, qualidade técnica, faltas)" : "Atraso ou pontualidade do dentista",
      date: relDate(-int(0, 20), 15),
    };
    await ensure("respostasNps",
      () => prisma.npsResponse.findFirst({ where: { surveyId: surveyNow.id, participantName: client.name } }),
      () => prisma.npsResponse.create({ data }));
  }

  // ---------- BI: valores do mês atual e anterior nos indicadores existentes ----------
  reseed("bi");
  const indicators = await prisma.biIndicator.findMany({ orderBy: { name: "asc" }, take: 60 });
  for (const ind of indicators) {
    for (const monthOffset of [0, -1]) {
      const d = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
      const month = d.getMonth() + 1;
      const year = d.getFullYear();
      const goal = Number(ind.goal) || 100;
      const value = Math.round(goal * (0.72 + rnd() * 0.38) * 100) / 100;
      await ensure("valoresBi",
        () => prisma.biIndicatorValue.findFirst({ where: { indicatorId: ind.id, unitId, month, year } }),
        () => prisma.biIndicatorValue.create({ data: { indicatorId: ind.id, unitId, month, year, value } }));
    }
  }

  // ---------- Painel de Atendimento: hoje, manhã e tarde ----------
  const pdvDefs = [
    ["08:00", "Manhã", "Concluido", "Concluido"],
    ["08:30", "Manhã", "Concluido", "Concluido"],
    ["09:00", "Manhã", "Pendente", "Concluido"],
    ["10:00", "Manhã", "Pendente", "Pendente"],
    ["11:00", "Manhã", "Faltou", "Pendente"],
    ["13:30", "Tarde", "Pendente", "Pendente"],
    ["14:30", "Tarde", "Pendente", "Pendente"],
    ["15:30", "Tarde", "Pendente", "Pendente"],
  ];
  reseed("painel");
  for (let i = 0; i < pdvDefs.length; i++) {
    const [time, period, clinicStatus, anamnesisStatus] = pdvDefs[i];
    const client = clients[(i * 5 + 4) % clients.length];
    const pro = pros[i % pros.length];
    const date = relDate(0);
    const data = {
      time, period, date, unitId,
      patientName: client.name, professionalName: pro.name,
      origin: pick(["Normal", "Indicação", "Google"]),
      specialty: pro.specName,
      clinicStatus, anamnesisStatus,
      indicationsDone: int(0, 4), indicationsTotal: 7,
    };
    await ensure("painelAtendimento",
      () => prisma.pdvAttendance.findFirst({ where: { unitId, date, time, patientName: client.name } }),
      () => prisma.pdvAttendance.create({ data }));
  }

  // ---------- resumo ----------
  console.log(`\nEmpresa de teste pronta: "${EMPRESA}" (${CIDADE})`);
  for (const [key, c] of Object.entries(counts)) {
    console.log(` - ${key}: ${c.criados} criados, ${c.existentes} já existiam`);
  }
  if (senhaGerada) {
    console.log("\n=== ANOTE O ACESSO (a senha só aparece agora) ===");
    console.log(`Empresa : ${EMPRESA}`);
    console.log(`Usuário : ${USUARIO}`);
    console.log(`Senha   : ${senhaGerada}`);
    console.log("Ao entrar, selecione a empresa/unidade acima na tela de seleção.");
  } else {
    console.log(`\nConta "${USUARIO}" já existia: senha mantida (não foi resetada).`);
    console.log(`Ao entrar, selecione a empresa/unidade "${EMPRESA}".`);
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
