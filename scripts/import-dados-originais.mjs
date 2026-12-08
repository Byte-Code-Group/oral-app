// Importa os dados cadastrais reais extraídos do ERP original para o banco novo.
//
// ATENÇÃO — O ARQUIVO dados-originais.json CONTÉM NOMES E USERNAMES DE
// PROFISSIONAIS E NÃO VAI PARA O GIT (o repositório é público).
// Antes de rodar: baixe/copie o dados-originais.json para a RAIZ do projeto
// (~/dev/personal/oral-app/dados-originais.json) e rode:
//   node scripts/import-dados-originais.mjs [caminho-do-json]
// Sem argumento, o script lê ./dados-originais.json (raiz do projeto).
// O script é idempotente: pode rodar de novo sem duplicar nada (upsert por
// nome/username).
//
// O que ele importa:
// - 4 unidades; 18 especialidades ativas (+ 27 desativadas, com flag active=false)
// - 150 procedimentos da tabela "ORALDENTS - PARTICULAR | ORALDENTS ARCOS 02/2025"
//   (price = VLPROC, basePrice = VLBASE, bonus, disabled) + linhas da PriceTable
// - 67 convênios/operadoras (Tipo/Status por convênio não foram extraídos — só as
//   contagens agregadas; ficam com kind "Cadastro" e status "Ativo" padrão)
// - 4 cadeiras de Arcos (o horário vai sem o nome da profissional)
// - 20 prestadores (nome + username; CRO não foi extraído e fica vazio; o vínculo
//   unidade/especialidade só é gravado quando a unidade é uma das 4 do sistema —
//   as unidades citadas na extração são da rede toda e NÃO são criadas aqui;
//   o detalhamento completo por prestador fica só no JSON, fora do repo)
// - 4 contas bancárias (banco, agência, conta) como contas financeiras
//
// Requer DATABASE_URL no .env e o Prisma Client gerado (npx prisma generate).
// Não roda sem Postgres; no Fedora: docker compose up -d && npx prisma migrate dev.

import { PrismaClient } from "@prisma/client";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const prisma = new PrismaClient();

const jsonPath = resolve(process.argv[2] ?? "./dados-originais.json");
if (!existsSync(jsonPath)) {
  console.error(`Arquivo não encontrado: ${jsonPath}`);
  console.error("Copie o dados-originais.json para a raiz do projeto e rode novamente.");
  process.exit(1);
}
const data = JSON.parse(readFileSync(jsonPath, "utf8"));
const PRICE_TABLE = data.priceTable?.name ?? "ORALDENTS - PARTICULAR | ORALDENTS ARCOS 02/2025";

const counts = { units: 0, specialties: 0, procedures: 0, priceTableRows: 0, agreements: 0, chairs: 0, professionals: 0, bankAccounts: 0 };
const skipped = [];

async function main() {
  // Unidades (4)
  const unitIds = {};
  for (const u of data.units ?? []) {
    const rec = await prisma.unit.upsert({
      where: { name: u.name },
      update: {},
      create: { name: u.name, city: u.name.split(" - ")[1] ?? null },
    });
    unitIds[u.name] = rec.id;
    counts.units++;
  }

  // Especialidades (ativas + desativadas)
  const specIds = {};
  async function upsertSpecialty(s, active) {
    if (!s.name) {
      skipped.push(`especialidade de nome em branco (código ${s.code}) — mantida só no JSON`);
      return;
    }
    const rec = await prisma.specialty.upsert({
      where: { name: s.name },
      update: { code: s.code ?? null, treatmentType: s.treatmentType ?? null, active },
      create: { name: s.name, code: s.code ?? null, treatmentType: s.treatmentType ?? null, active },
    });
    specIds[s.name] = rec.id;
    counts.specialties++;
  }
  for (const s of data.specialties?.active ?? []) await upsertSpecialty(s, true);
  for (const s of data.specialties?.disabled ?? []) await upsertSpecialty(s, false);

  // Procedimentos (150) + linhas da tabela de preços
  const existingProcs = await prisma.procedure.findMany({ select: { id: true, name: true } });
  const procByName = new Map(existingProcs.map((p) => [p.name, p.id]));
  for (const p of data.procedures ?? []) {
    const payload = {
      price: p.procPrice,
      basePrice: p.basePrice ?? null,
      bonus: p.bonus ?? 0,
      disabled: p.disabled === true,
    };
    if (procByName.has(p.name)) {
      await prisma.procedure.update({ where: { id: procByName.get(p.name) }, data: payload });
    } else {
      const created = await prisma.procedure.create({ data: { name: p.name, ...payload } });
      procByName.set(p.name, created.id);
    }
    counts.procedures++;
    const row = await prisma.priceTable.findFirst({ where: { name: PRICE_TABLE, procedureName: p.name } });
    if (row) {
      await prisma.priceTable.update({ where: { id: row.id }, data: { price: p.procPrice } });
    } else {
      await prisma.priceTable.create({ data: { name: PRICE_TABLE, procedureName: p.name, price: p.procPrice } });
    }
    counts.priceTableRows++;
  }

  // Convênios / operadoras (67) — nomes completos da tela, tipo (O/C/P), status e planos.
  // Nomes antigos abreviados são renomeados para a forma completa.
  const RENAME_AGREEMENTS = {
    "aSEETHUR": "aSEETHUR - Operadora",
    "AUTO ESCOLA": "AUTO ESCOLA SUPER",
    "BELO DENTE": "BELO DENTE SAUDE MED ODONTOLOGIA LTD",
    "CENIBRA": "CENIBRA CELULOSE NIPO-BRASILEIRA",
    "COPASA": "COPASA ASSOCIAÇÃO DE ASSISTÊN",
    "SEETHUR - ACERTO NA CLINICA": "SEETHUR - ACERTO NA CLINICA (ASSOCIADOS)",
    "UNIODONTO AMPARO": "UNIODONTO AMPARO (CONVENIO P)",
  };
  for (const [oldName, newName] of Object.entries(RENAME_AGREEMENTS)) {
    const oldRec = await prisma.agreement.findFirst({ where: { name: oldName } });
    if (oldRec && !(await prisma.agreement.findFirst({ where: { name: newName } }))) {
      await prisma.agreement.update({ where: { id: oldRec.id }, data: { name: newName } });
    }
  }
  const agreementItems = data.agreements?.items ?? (data.agreements?.names ?? []).map((name) => ({ name, type: "Cadastro", status: "Ativo" }));
  for (const item of agreementItems) {
    let rec = await prisma.agreement.findFirst({ where: { name: item.name } });
    if (rec) {
      await prisma.agreement.update({ where: { id: rec.id }, data: { kind: item.type ?? "Cadastro", status: item.status ?? "Ativo" } });
    } else {
      rec = await prisma.agreement.create({ data: { name: item.name, kind: item.type ?? "Cadastro", status: item.status ?? "Ativo", value: 0 } });
      counts.agreements++;
    }
    if (item.plansVerified && Array.isArray(item.plans)) {
      await prisma.plan.deleteMany({ where: { agreementId: rec.id } });
      for (const p of item.plans) {
        await prisma.plan.create({ data: { name: p.name, principal: p.principal === true, status: p.status ?? "Ativo", agreementId: rec.id } });
      }
    }
  }

  // Cadeiras — o horário vai sem o nome do profissional (só no JSON privado).
  // Remove os "Consultório N" genéricos do seed nas unidades que agora têm cadeiras reais.
  const chairUnits = [...new Set((data.chairs ?? []).map((c) => c.unit).filter((u) => unitIds[u]))];
  for (const u of chairUnits) {
    await prisma.chair.deleteMany({ where: { unitId: unitIds[u], name: { startsWith: "Consultório " } } });
  }
  for (const c of data.chairs ?? []) {
    const unitId = unitIds[c.unit];
    if (!unitId) {
      skipped.push(`cadeira ${c.name}: unidade ${c.unit} não existe no sistema`);
      continue;
    }
    let schedule = c.schedule ?? null;
    if (schedule) {
      for (const n of [c.provider, ...(c.providers ?? [])].filter(Boolean)) schedule = schedule.split(n).join("");
      schedule = schedule.replace(/,\s*,/g, ",").replace(/:\s*,/g, ":").replace(/\s{2,}/g, " ").replace(/^\s*,\s*/, "").replace(/;\s*,/g, ";").trim() || null;
    }
    const existing = await prisma.chair.findFirst({ where: { name: c.name, unitId } });
    if (existing) {
      await prisma.chair.update({ where: { id: existing.id }, data: { schedule } });
    } else {
      await prisma.chair.create({ data: { name: c.name, unitId, schedule } });
    }
    counts.chairs++;
  }

  // Prestadores (20) — nome + username + CRO (só 6 dos 20 têm CRO cadastrado)
  for (const p of data.professionals ?? []) {
    if (!p.username) {
      skipped.push(`prestador ${p.name}: sem username, ignorado`);
      continue;
    }
    let specialtyId = null;
    let unitId = null;
    const firstAssignment = (p.units ?? [])[0];
    if (firstAssignment) {
      if (unitIds[firstAssignment.unit]) unitId = unitIds[firstAssignment.unit];
      const firstSpec = (firstAssignment.specialties ?? [])[0];
      if (firstSpec && specIds[firstSpec]) specialtyId = specIds[firstSpec];
    }
    await prisma.professional.upsert({
      where: { username: p.username },
      update: { name: p.name, cro: p.cro ?? null, specialtyId, unitId },
      create: { name: p.name, username: p.username, cro: p.cro ?? null, specialtyId, unitId },
    });
    counts.professionals++;
  }

  // Contas bancárias (4) — banco, agência e conta; upsert por banco+agência+conta.
  // A conta ASAAS veio como "{{conta}}" na extração (placeholder exibido na tela):
  // o número fica guardado como veio, mas o nome exibido omite o placeholder.
  const arcosId = unitIds["OralDents - Arcos"] ?? null;
  for (const b of data.financeiro?.contasBancarias ?? []) {
    const short = String(b.banco ?? "").split(" - ").pop().trim();
    const conta = String(b.conta ?? "");
    const name = conta.includes("{{") ? `${short} — Ag. ${b.agencia}` : `${short} — Ag. ${b.agencia} — CC ${conta}`;
    await prisma.financialAccount.upsert({
      where: { bank_agency_accountNumber: { bank: b.banco, agency: b.agencia, accountNumber: b.conta } },
      update: { name, kind: "Conta Bancária", unitId: arcosId },
      create: { name, kind: "Conta Bancária", bank: b.banco, agency: b.agencia, accountNumber: b.conta, unitId: arcosId },
    });
    counts.bankAccounts++;
  }

  console.log("Importação concluída:", counts);
  if (skipped.length > 0) {
    console.log("Ignorados / observações:");
    for (const s of skipped) console.log(" - " + s);
  }
  console.log("Obs.: vínculos unidade/especialidade de prestadores só foram gravados quando a unidade é uma das 4 do sistema; o resto fica só no JSON.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
