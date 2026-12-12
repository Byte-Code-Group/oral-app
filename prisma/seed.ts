
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
const UNITS = ["OralDents - Arcos", "OralDents - Bambui", "OralDents - Formiga", "OralDents - Piumhi"];
// Cadeiras: nomes e horários reais da extração (agenda semanal 06–12/12/2026);
// horários sem nome de profissional (os nomes ficam só no JSON privado).
const CHAIRS: Record<string, Array<{ name: string; schedule?: string }>> = {
  "OralDents - Arcos": [
    { name: "1º Consultório", schedule: "Seg–Qui 08:00–11:00 e 12:00–19:00; Sex 08:00–11:00 e 12:00–19:00; Sáb 08:00–12:00; Dom fechado" },
    { name: "2º Consultório", schedule: "Seg–Qui 08:00–11:00 e 12:00–19:00; Sáb 08:00–12:00; Dom fechado" },
    { name: "3º Consultório" },
    { name: "4º Consultório" },
  ],
  "OralDents - Bambui": [
    { name: "1º Consultório", schedule: "Seg–Sex 08:00–11:00 e 13:00–19:30; Sáb 08:00–11:30; Dom fechado" },
    { name: "2º Consultório", schedule: "Sem profissional na semana 06–12/12/2026; Seg–Sex livre; Sáb 08:00–11:30 livre; Dom fechado" },
    { name: "3º Consultório", schedule: "Seg–Sex 08:00–11:00 e 12:00–19:30; Sáb 08:00–12:00; Dom fechado" },
    { name: "4º Consultório", schedule: "Sem profissional na semana 06–12/12/2026; Seg–Sex livre; Sáb 08:00–11:30 livre; Dom fechado" },
  ],
  "OralDents - Formiga": [
    { name: "1º Consultório", schedule: "Seg 08:00–11:00 e 13:00–19:10; Ter 08:00–12:00 e 13:00–19:10; Qua–Sex 08:00–11:00 e 13:00–19:10; Sáb 08:00–12:00; Dom fechado" },
    { name: "2º Consultório", schedule: "Seg 09:00–12:00 e 13:00–19:30; Ter 08:00–11:00 e 13:00–19:10; Qua–Qui 09:00–12:00 e 13:00–19:30; Sex livre; Sáb 08:00–11:50 livre; Dom fechado" },
    { name: "3º Consultório", schedule: "Seg–Sex 08:30–12:00 e 14:00–20:00; Sáb 08:00–12:00; Dom fechado" },
    { name: "4º Consultório", schedule: "Seg–Qui 09:00–12:00 e 14:00–19:00; Sex livre; Sáb 08:00–11:50 livre; Dom fechado" },
    { name: "5º Consultório", schedule: "Seg–Qui livre; Sex 08:30–11:00 e 12:00–18:10; Sáb 08:00–11:50 livre; Dom fechado" },
  ],
  "OralDents - Piumhi": [
    { name: "1º Consultório", schedule: "Seg–Sex 08:30–12:00 e 14:00–19:00; Sáb 08:00–12:00; Dom livre; intervalo 12:00–13:00 todos os dias" },
    { name: "2º Consultório", schedule: "Seg–Sáb 08:00–11:30 e 13:00–18:30; Dom livre; intervalo 12:00–13:00 todos os dias" },
    { name: "3º Consultório", schedule: "Seg–Qui 08:00–12:00 e 14:00–18:30; Sex–Sáb livre; intervalo 12:00–13:00 todos os dias" },
    { name: "4º Consultório", schedule: "Seg–Sex 08:00–11:30 e 13:00–18:30; Sáb 08:00–12:00; Dom livre; intervalo 12:00–13:00 todos os dias" },
    { name: "5º Consultório", schedule: "Sem profissional na semana 06–12/12/2026; livre todos os dias; intervalo 12:00–13:00 todos os dias" },
    { name: "6º Consultório", schedule: "Sem profissional na semana 06–12/12/2026; livre todos os dias; intervalo 12:00–13:00 todos os dias" },
  ],
};
async function main() {
  const hash = await bcrypt.hash("Admin@123", 10);
  const profile = await prisma.userProfile.upsert({ where: { name: "Administrador" }, update: {}, create: { name: "Administrador", permissions: "todos" } });
  const user = await prisma.user.upsert({ where: { username: "gestao" }, update: { passwordHash: hash, displayName: "Gestao", company: "Oraldents", profileId: profile.id }, create: { username: "gestao", passwordHash: hash, displayName: "Gestao", company: "Oraldents", profileId: profile.id } });
  const units: Record<string, { id: string }> = {};
  for (const name of UNITS) {
    const u = await prisma.unit.upsert({ where: { name }, update: {}, create: { name, city: name.split(" - ")[1] } });
    units[name] = u;
    await prisma.userUnit.upsert({ where: { userId_unitId: { userId: user.id, unitId: u.id } }, update: {}, create: { userId: user.id, unitId: u.id } });
    for (const c of CHAIRS[name]) {
      const existing = await prisma.chair.findFirst({ where: { name: c.name, unitId: u.id } });
      if (!existing) await prisma.chair.create({ data: { name: c.name, unitId: u.id, schedule: c.schedule ?? null } });
    }
  }
  const arcos = units["OralDents - Arcos"];
  const specs = ["Clínica Geral", "Ortodontia", "Implantodontia", "Prótese", "Endodontia"];
  const specRecs: Record<string, { id: string }> = {};
  for (const s of specs) specRecs[s] = await prisma.specialty.upsert({ where: { name: s }, update: {}, create: { name: s } });
  // Especialidades reais da extração — 18 ativas da tabela Especialidades
  // (código, nome, tipo de tratamento). "Clínica Geral" continua como especialidade
  // de exemplo acima porque os profissionais de exemplo a usam.
  const realSpecs: Array<[string, number | null, string | null]> = [
    ["", 0, ""],
    ["Botox", 2, "Implantodontia"],
    ["Dentística", 10, "Clínica Geral"],
    ["Diagnostico", 13, "Clínica Geral"],
    ["DTM/Oclusao", 15, "Clínica Geral"],
    ["Emergencia", 16, "Clínica Geral"],
    ["Endodontia", 4, "Clínica Geral"],
    ["Especialidade Padrão", 1, "Padrão"],
    ["Estética", 1, "Clínica Geral"],
    ["Harmonizacao Orofacial", 1, "Implantodontia"],
    ["Implantodontia", 5, "Implantodontia"],
    ["Odontopediatria", 12, "Clínica Geral"],
    ["Oral Menor", 9, "Clínica Geral"],
    ["Ortodontia", 3, "Ortodontia"],
    ["Periodontia", 6, "Clínica Geral"],
    ["Prevenção", 14, "Clínica Geral"],
    ["Prótese", 7, "Prótese"],
    ["Radiologia", 11, "Clínica Geral"],
  ];
  for (const [name, code, treatmentType] of realSpecs) {
    if (!name) continue; // linha de Código 0 com nome em branco na tela — fica só no JSON
    specRecs[name] = await prisma.specialty.upsert({ where: { name }, update: { code, treatmentType, active: true }, create: { name, code, treatmentType, active: true } });
  }
  const pros = [
    { name: "Dra. Ana Paula Exemplo", cro: "MG-072040", spec: "Clínica Geral", chair: "2º Consultório" },
    { name: "Dr. Carlos Henrique Exemplo", cro: "25929", spec: "Ortodontia", chair: "1º Consultório" },
    { name: "Dra. Mariana Lopes Exemplo", cro: "MG-081122", spec: "Implantodontia", chair: "3º Consultório" },
    { name: "Dr. Pedro Almeida Exemplo", cro: "MG-093311", spec: "Prótese", chair: "4º Consultório" },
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
  // Procedimentos reais — tabela "ORALDENTS - PARTICULAR | ORALDENTS ARCOS 02/2025"
  // (tabela completa, itens 1–246 de 246; [nome, VLBASE, VLPROC, bônus, desabilitado?])
  const PRICE_TABLE_NAME = "ORALDENTS - PARTICULAR | ORALDENTS ARCOS 02/2025";
  const realProcedures: Array<[string, number, number, number, boolean?]> = [
    ["Abertura Cirúrgica para Dentes Inclusos/Semi-Inclusos", 86.24, 86.24, 0, true],
    ["Ajuste Oclusal por acrescimo", 321, 336, 0],
    ["Alectomia", 3413, 3570, 0],
    ["ALINHADOR ESTÉTICO RIZZU", 6477, 6775, 0],
    ["Alinhador invisível Oralaligner", 7950, 7950, 0],
    ["Alinhador Invisível Oralaligner - INTENSE", 4897, 9794, 0],
    ["Alinhador Invisível Oralaligner - PLACA EXTRA", 240, 240, 0],
    ["Alinhador Invisível Oralaligner - SETUP", 600, 600, 0, true],
    ["Alinhador Invisível Oralaligner - SLIM", 4474, 4474, 0],
    ["Alinhador Invisível Oralaligner - STANDARD", 7380, 7380, 0],
    ["Alinhador Invisível Oralaligner - SUPREME", 11750, 11750, 0],
    ["Aparelho Autoligável", 240, 1250, 0],
    ["Aparelho de Porcelana", 240, 252, 0],
    ["Aparelho de Safira", 1733, 1813, 0],
    ["Aparelho Ortodontico - Disjuntor de Hass", 758, 793, 0],
    ["Aparelho Ortodôntico - Arco Lingual", 758, 793, 0],
    ["Aparelho Ortodôntico - Barra Palatina", 758, 793, 0],
    ["Aparelho Ortodôntico - Hyrax", 758, 793, 0],
    ["Aparelho Ortodôntico - Mantenedor de Espaço", 758, 793, 0],
    ["Aparelho Ortodôntico - Mascara de Orto", 419, 840, 0],
    ["Aparelho Ortodôntico Fixo - Metálico", 1300, 700, 0],
    ["Apicetomia Birradicular com Obturação Retrógrada", 800, 837, 0],
    ["Apicetomia Multirradiculares com Obturação Retrograda", 800, 837, 0],
    ["Apicetomia Unirradicular com Obturação Retrógrada", 800, 837, 0],
    ["Aplicação de selante de Fóssulas e Fissuras", 107, 112, 0],
    ["Atividade Educativa em saúde Bucal", 34.26, 34.26, 0, true],
    ["Aumento de Coroa Clínica", 509, 533, 0],
    ["Banda Alça (Mantenedor Unilateral)", 434, 454, 0],
    ["Bichectomia (Bilateral)", 5353, 5600, 0],
    ["Bichectomia day", 2008, 2101, 0],
    ["Bioestimulador - 0,5 ml", 954, 998, 0],
    ["Bioestimulador - 1 ml", 1907, 1995, 0],
    ["Bisnaga de clareamento individual", 84, 88, 0],
    ["Blindagem para prótese", 99, 104, 0],
    ["Botox - Glabela", 502, 526, 0],
    ["Botox - Labio Caido", 402, 421, 0],
    ["Botox - Levantar nariz", 402, 421, 0],
    ["Botox - Levantar ou Abaixar Sobrancelha", 603, 631, 0],
    ["Botox - Masseter (Bruxismo)", 3252, 3402, 0],
    ["Botox - Nasal (Nariz de Coelho)", 302, 316, 0],
    ["Botox - Pés de Galinha", 502, 526, 0],
    ["Botox - Sorriso Gengival", 502, 526, 0],
    ["Botox - Terco superior da face (4 areas)", 1707, 1786, 0],
    ["Botox - Testa", 803, 840, 0],
    ["Botox Day (4 areas)", 1406, 1471, 0],
    ["Bracket Metal", 17, 17, 0],
    ["Captura para Protocolo Inferior", 497, 520, 0],
    ["Captura para Protocolo Superior", 745, 780, 0],
    ["Cirurgia a Retalho c/ Osteotomia (acima de 3 elementos)", 803, 840, 0],
    ["Cirurgia a Retalho c/ Osteotomia (até 3 elementos)", 669, 700, 0],
    ["Clareamento a Laser por Arcada", 620, 649, 0],
    ["Clareamento Caseiro com uso de Moldeira (por arcada)", 357, 374, 0],
    ["Clareamento Caseiro com Uso de Moldeira (Scanner + Moldeira) - Por Arcada", 374, 374, 0],
    ["Clareamento de Dente Desvitalizado (sessao)", 248, 260, 0],
    ["COMBO MANUTENCAO ALINHADOR (RAIOX+LIMPEZA+CLAREAMENTO)", 400, 400, 0],
    ["Combo peeling e intradermoterapia", 502, 526, 0],
    ["Conserto Simples (FEITO NA CLINICA)", 124, 130, 0],
    ["Conserto Simples (FEITO NO LABORATORIO)", 306, 321, 0],
    ["Consulta de controle de contenção", 65, 68, 0],
    ["Consulta Odontológica Controle (endo, perio)", 67, 71, 0],
    ["Consulta Odontológica de Urgência", 49.18, 49.18, 0, true],
    ["Consulta Odontológica de Urgência - Entre 20 e 07 horas", 188, 197, 0],
    ["Consulta Odontológica em Bebes (0 a 6 MESES)", 400, 400, 0],
    ["Consulta Oralaligner", 208, 208, 0],
    ["Contenção Fixa Inferior", 130, 136, 0],
    ["Contenção Fixa Superior", 477, 499, 0],
    ["Contenção Móvel Superior", 477, 499, 0],
    ["Contenção Oralaligner", 208, 400, 0],
    ["Controle de Hemorragia com Aplicação de Agent Hemostát em Região Buco-Max-Facial", 134, 141, 0],
    ["Coroa Art Glass", 1114, 1166, 0],
    ["Coroa de Jaqueta Acrílica", 396, 415, 0],
    ["Coroa Metalocerâmica sobre implante Cone Morse", 2030, 2124, 0],
    ["Coroa Metalocerâmica sobre Implante EX", 1579, 1652, 0],
    ["Coroa Provisória Imediata", 124, 130, 0],
    ["Coroa Provisória Prensada", 297, 311, 0],
    ["Coroa Provisória Prensada Simples", 297, 311, 0],
    ["Coroa Provisória sobre Implantes - (Grupo)", 0, 0, 0],
    ["Coroa Provisória sobre Implantes - (Unitária)", 500, 523, 0],
    ["Coroa Total Cerâmica Pura", 1634, 1710, 0],
    ["Coroa Total Melalocerâmica", 1362, 1425, 0],
    ["Coroa Total Metálica", 906, 948, 0],
    ["Correção de Bridas Musculares", 268, 281, 0],
    ["Correção de Torus Mandibular Bilateral", 800, 837, 0],
    ["Correção de Torus Palatino", 800, 837, 0],
    ["Curativo de Demora em Endo", 174, 183, 0],
    ["Deslize Lateral de Retalho", 1071, 1121, 0],
    ["Diagnóstico (Definição do tratamento c/ Rx, triagem, encaminhamentos necessários)", 27, 29, 0],
    ["Enceramento diagnostico", 81, 85, 0],
    ["Enxerto Gengival Livre por Segmento", 1071, 1121, 0],
    ["Enxerto Ósseo - Autógeno", 1985, 2077, 0],
    ["Enxerto Osseo Granulado", 677, 709, 0],
    ["Enxerto Óssseo", 1031, 1079, 0],
    ["Exame Histopatológico", 268, 281, 0],
    ["Exeresse Calculo Salivar", 74, 78, 0],
    ["Exodontia a Retalho", 134, 141, 0],
    ["Exodontia de Dente Incluso", 495, 518, 0],
    ["Exodontia de Dente Semi-Incluso", 375, 393, 0],
    ["Exodontia de Raiz Residual - Raiz Retentiva", 134, 141, 0],
    ["Exodontia de Terceiro Molar Erupcionado", 188, 197, 0],
    ["Exodontia Simples Anterior", 134, 141, 0],
    ["Exodontia simples de Decíduos", 134, 141, 0],
    ["Exodontia Simples Posterior", 134, 141, 0],
    ["Faceta em Porcelana", 1634, 1710, 0],
    ["Faceta em Resina", 402, 421, 0],
    ["Falta a consulta não justificada - Clínica geral", 0, 0, 0, true],
    ["Falta a consulta não justificada - Ortodontia", 0, 0, 0, true],
    ["Fio de Moldado Para Lift", 703, 736, 0],
    ["Fio Especializado para Lifit", 563, 589, 0],
    ["Fio Liso", 141, 148, 0],
    ["Fio Nouse", 502, 526, 0],
    ["Fio Parafuso", 201, 211, 0],
    ["Fio Tube", 502, 526, 0],
    ["Frenectomia Labial", 669, 700, 0],
    ["Frenectomia Lingual em Bebes (0 a 6 MESES)", 1200, 1200, 0],
    ["Gengivectomia", 268, 281, 0],
    ["Higienizacao de Protocolo", 750, 785, 0],
    ["Home care", 703, 736, 0],
    ["Imobilização Dentária - até 6 Dentes - Contenção c/ Resina Foto", 535, 560, 0],
    ["Implante Cone Morse", 1691, 1769, 0],
    ["Implante Dentário Ósseointegrado EX", 1466, 1534, 0],
    ["Implante Provisório Imediato (IPI)", 677, 709, 0],
    ["Implantes - Overdenture Inferior", 3130, 3274, 0],
    ["Implantes - Overdenture Superior", 5218, 5459, 0],
    ["Implantes - Protocolo Inferior", 5705, 5968, 0],
    ["Implantes - Protocolo Superior", 7193, 7524, 0],
    ["Incisão e Drenagem Extra-Oral de Abscesso ou Flegmão Região BMF", 134, 141, 0],
    ["Intradermoterapia (sessao)", 352, 369, 0],
    ["Kit Limpeza", 0, 0, 0, true],
    ["Laser Terapia Infra Vernelho", 121, 127, 0],
    ["Laser Terapia Vermelho", 121, 127, 0],
    ["Laserterapia Ilib", 201, 211, 0],
    ["Laserterapia Ilib - 10 sessoes", 2008, 2101, 0],
    ["Lente de Contato Dental", 2228, 2331, 0],
    ["Levantamento do Soalho do Seio Maxilar", 2481, 2596, 0],
    ["Limpeza Bonificada OralDents - Comércio", 0, 0, 0],
    ["Limpeza Bonificada OralDents - Orto", 0, 0, 0],
    ["Limpeza Completa (profi/ultrasson/raspagem)", 161, 169, 0],
    ["Limpeza De Prospecção", 50, 58, 0],
    ["Limpeza indicacao (70%)", 130, 65, 0],
    ["Limpeza Ortodontia - COMBO", 65, 68, 0],
    ["Lipo aspirativa de papada", 4015, 4200, 0],
    ["Lipo Enzimatica de Papada", 402, 421, 0],
    ["Manutencao - Alinhador Oralaligner Plano Intense", 169, 169, 0],
    ["Manutencao - Alinhador Oralaligner Plano Slim", 169, 169, 0],
    ["Manutencao - Alinhador Oralaligner Plano Standard", 169, 169, 0],
    ["Manutencao - Alinhador Oralaligner Plano Supreme", 169, 169, 0],
    ["MANUTENCAO APARELHO ORTODONTICO (SEM VINCULO)", 195, 204, 0],
    ["Manutenção de Aparelho Fixo - Autoligável", 249, 253, 7],
    ["Manutenção de Aparelho Fixo - OralDents Fidelidade", 149, 153, 5],
    ["Manutenção de Aparelho Fixo - Porcelana", 245, 249, 7],
    ["Manutenção de Aparelho Fixo - Safira", 244.8, 248.8, 9],
    ["Manutencao de aparelho ortodontico ortopedico", 98, 103, 0],
    ["Microagulhamento", 703, 736, 0],
    ["Mini Implante", 361, 378, 0],
    ["Núcleo de Preenchimento", 99, 104, 0],
    ["Núcleo de Preenchimento (Dentistica)", 107, 112, 0],
    ["Núcleo Metálico Fundido", 446, 467, 0],
    ["Onlay/Inlay de Resina", 891, 932, 0],
    ["Onlay/Inlay Porcelana", 1238, 1295, 0],
    ["Oralaligner - SETUP", 450, 450, 0],
    ["Pasta CTZ (Capiello)", 402, 421, 0],
    ["Pasta Ortodontica", 22, 24, 0],
    ["Peeling (sessao)", 352, 369, 0],
    ["Piercing Dentário", 322, 337, 0],
    ["Pino Pré Fabricado - Dentistica", 375, 393, 0],
    ["Pino Pré Fabricado - Protese", 347, 363, 0],
    ["Placa de Mordida Mio relaxante - JIG", 867, 907, 0],
    ["Placa Reposicionadora", 4951, 5179, 0],
    ["PPP em Acrílico c/ ou s/ Grampo", 867, 907, 0],
    ["Preenchimento Facial - 0,5 ML", 854, 894, 0],
    ["Preenchimento Facial - 1 ML", 1707, 1786, 0],
    ["Preenchimento Labial - 0,5 ML", 803, 840, 0],
    ["Preenchimento Labial - 1 ML", 1606, 1680, 0],
    ["Preenchimento Labial - 2 ML", 2811, 2941, 0],
    ["Profilaxia Polimento Coronário", 15, 16, 0],
    ["Prótese - Overdenture Inferior", 3213, 3361, 0],
    ["Prótese - Overdenture Superior", 3253, 3403, 0],
    ["Prótese - Protocolo Inferior", 12153, 12713, 0],
    ["Prótese - Protocolo Superior", 13889, 14528, 0],
    ["Prótese Parcial Fixa em Metalocerâmica (Ponte)", 1386, 1450, 0],
    ["Prótese Parcial Removível Bilaterais - por Encaixe (Roach)", 3218, 3367, 0],
    ["Prótese Parcial Removível Bilaterais Flexível - DEFLEX", 3218, 3367, 0],
    ["Prótese Parcial Removível com Grampos Bilaterais - (Roach)", 1609, 1684, 0],
    ["Prótese Total Caracterizada STG", 2179, 2280, 0],
    ["Prótese Total Imediata", 1376, 1440, 0],
    ["Prótese Total Normal (Dentadura)", 1376, 1440, 0],
    ["Protocoll", 1606, 1680, 0],
    ["Pulpototomia em Dente Deciduo", 188, 197, 0],
    ["Radiografia Bite-wing", 35, 37, 0],
    ["Radiografia Panoramica", 96, 110, 0],
    ["Radiografia Periapical", 39.8, 42, 0],
    ["Radiografias para Endodontia", 102, 107, 0],
    ["Radiologia - Scaneamento Digital Intraoral - Por elemento", 160, 160, 0],
    ["Radiologia - Telerradiografia > Clínica Geral > Odontologia", 120, 240, 0],
    ["Radiologia - Tomografia Computadorizada - Até 2 Dentes > Clínica Geral > Odontologia", 400, 800, 0],
    ["Radiologia - Tomografia Dental Total -Maxila > Clínica Geral > Odontologia", 450, 900, 0],
    ["Raspagem Sub-Gengival / Alisamento Radicular", 455, 476, 0],
    ["Raspagem Supra-Gengival", 67, 71, 0],
    ["Reajuste Anual - Manutenção Orto 2023", 5, 5, 0, true],
    ["Recimentação de Peças, Coroas e Provisórios", 134, 141, 0],
    ["Recimentação de Trabalhos Protéticos", 54, 57, 0],
    ["Reembasamento de Prótese Total ou Parcial-Imediata", 248, 260, 0],
    ["Reimplante de Dente por Elemento", 402, 421, 0],
    ["Remoção de Núcleo Intrarradicular", 482, 505, 0],
    ["Remoção de Peças Métalicas e Coroas", 124, 130, 0],
    ["Remoção Implante", 339, 355, 0],
    ["Reparo de Overdenture", 1128, 1180, 0],
    ["Rescisão de Contrato de Ortodontia", 4874, 5100, 0],
    ["Restauração em Amalgama - 1 Face", 134, 141, 0],
    ["Restauração em Amalgama - 2 Faces", 161, 169, 0],
    ["Restauração em Amalgama - 3 Faces", 174, 183, 0],
    ["Restauração em Amálgama - 4 Faces", 188, 197, 0],
    ["Restauração em Ionômero de Vidro - 1 Face", 57, 60, 0],
    ["Restauração em Resina Fotopolimerizável - 1 Face", 129, 135, 0],
    ["Restauração em Resina Fotopolimerizável - 2 Faces", 156, 164, 0],
    ["Restauração em Resina Fotopolimerizável - 3 Faces", 169, 177, 0],
    ["Restauração em Resina Fotopolimerizável - 4 Faces", 180, 189, 0],
    ["Restauração Metálica Fundida", 681, 713, 0],
    ["Restauração Temporária / Tratamento Expectante", 124, 130, 0],
    ["Retirada de Aparelho + Limpeza", 500, 500, 0],
    ["Retratamento endodôntico birradicular", 833, 872, 0],
    ["Retratamento endodôntico multirradicular", 1127, 1179, 0],
    ["Retratamento endodôntico unirradicular", 592, 620, 0],
    ["Rinomodelacao - 0,5 ML", 854, 894, 0],
    ["Rinomodelacao - 1 ML", 1707, 1786, 0],
    ["Rosqueamento de implante", 271, 284, 0],
    ["Scaneamento Digital - Intraoral", 400, 400, 0],
    ["Sedacao com oxido nitroso", 1007, 1007, 0],
    ["Selante", 107, 112, 0],
    ["Skimbooter", 352, 369, 0],
    ["Sulcoplastia", 188, 197, 0],
    ["Teste de Fluxo Salivar", 188, 197, 0],
    ["Tracionamento Cirúrgico com Finalidade Ortodôntica", 696, 729, 0],
    ["Tratamento de Abcesso Periodontal Agudo", 81, 85, 0],
    ["Tratamento de Alveolite", 134, 141, 0],
    ["Tratamento de Odontalgias Aguda/Pulpectomia/Urg. Endodôntica", 134, 141, 0],
    ["Tratamento de perfuração endodôtica", 760, 795, 0],
    ["Tratamento de Urgência de Abcessos Periapicais e Extra-Orais", 134, 141, 0],
    ["Tratamento endodôntico Birradicular", 670, 701, 0],
    ["Tratamento Endodôntico em Dente Decíduo", 760, 795, 0],
    ["Tratamento endodôntico Multirradicular", 893, 935, 0],
    ["Tratamento endodôntico Unirradicular", 536, 561, 0],
    ["Troca de Aparelho Ortodontico", 434, 454, 0],
    ["Ulectomia", 268, 281, 0],
    ["Ulotomia", 268, 281, 0],
    ["viscosuplementacao da ATM", 1205, 1261, 0],
  ];
  const existingProcNames = new Set((await prisma.procedure.findMany({ select: { name: true } })).map((p) => p.name));
  for (const [name, basePrice, procPrice, bonus, disabled] of realProcedures) {
    if (!existingProcNames.has(name)) {
      await prisma.procedure.create({ data: { name, price: procPrice, basePrice, bonus, disabled: disabled === true } });
      existingProcNames.add(name);
    }
    const row = await prisma.priceTable.findFirst({ where: { name: PRICE_TABLE_NAME, procedureName: name } });
    if (!row) await prisma.priceTable.create({ data: { name: PRICE_TABLE_NAME, procedureName: name, price: procPrice } });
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
  for (const c of clients) clientRecs.push(await prisma.client.create({ data: { ...c, birthDate: new Date("1990-05-10"), address: "Rua Exemplo", number: "100", district: "Centro", cep: "35588-000", uf: "MG", city: "Arcos", agreement: "Particular", unitId: arcos.id } }));
  const professionals = await prisma.professional.findMany({ take: 4 });
  const statuses = ["Agendado", "Confirmado", "Atendido", "Agendado", "Confirmado"];
  // Datas de exemplo relativas a hoje, para o dashboard sempre mostrar dados após o seed.
  const relDate = (off: number) => {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const m0 = d.getMonth();
    d.setDate(d.getDate() + off);
    if (off < 0 && d.getMonth() !== m0) { d.setMonth(m0); d.setDate(1); }
    return d;
  };
  const apptDate = (i: number) => { const d = relDate(i < 3 ? 0 : 1); d.setHours(9, 0, 0, 0); return d; };
  for (let i = 0; i < 5; i++) {
    await prisma.appointment.create({ data: { date: apptDate(i), time: `${String(8 + i).padStart(2, "0")}:00`, clientId: clientRecs[i].id, professionalId: professionals[i % professionals.length].id, specialty: "Clínica Geral", procedureName: procedures[i].name, durationMin: 30, status: statuses[i], unitId: arcos.id } });
  }
  for (const a of ["Dentalvidas", "Oralvidas"]) {
    await prisma.agreement.create({ data: { name: a, kind: "Cadastro", status: "Ativo", value: 0 } });
    await prisma.agreement.create({ data: { name: `${a} - Acompanhamento`, kind: "Acompanhamento", status: "Ativo", value: 12500 } });
  }
  // Convênios/operadoras reais da extração (67, na ordem da tela): [nome, tipo (O/C/P), status].
  // O tipo vai no campo kind, que é a coluna Tipo da tela de Convênios.
  // Planos verificados nos 67 convênios.
  const realAgreements: Array<[string, string, string]> = [
    ["ABERTA SAUDE", "O", "Ativo"],
    ["aSEETHUR - Operadora", "O", "Inativo"],
    ["AUTO ESCOLA SUPER", "C", "Ativo"],
    ["BELO DENTE SAUDE MED ODONTOLOGIA LTD", "O", "Inativo"],
    ["BOLETO ES", "P", "Ativo"],
    ["BRASIL CREDCARD", "P", "Ativo"],
    ["CARTAO DE TODOS", "P", "Ativo"],
    ["CARTAO MULTI", "P", "Ativo"],
    ["CASU FAMILIA", "P", "Ativo"],
    ["CENIBRA CELULOSE NIPO-BRASILEIRA", "O", "Ativo"],
    ["CIDCOM", "C", "Ativo"],
    ["CONTRATO PLANO ORALVIDAS", "O", "Ativo"],
    ["CONVENIO - UNIMED", "O", "Ativo"],
    ["CONVENIO ADEFOM", "P", "Ativo"],
    ["CONVENIO ASSOCIADOS", "P", "Ativo"],
    ["CONVENIO BELO DENTE", "O", "Ativo"],
    ["CONVENIO BIOEXTRATUS", "C", "Ativo"],
    ["CONVENIO EM VIDA", "C", "Ativo"],
    ["CONVENIO FABRIL", "C", "Ativo"],
    ["CONVENIO FAMBACORD", "P", "Ativo"],
    ["CONVENIO HOSPERCARD", "P", "Ativo"],
    ["CONVENIO SINDICATO", "C", "Ativo"],
    ["CONVENIO SINDICATO MUNICIPAL", "O", "Ativo"],
    ["CONVENIO SINTRAM", "C", "Ativo"],
    ["CONVENIOS (C)", "C", "Ativo"],
    ["CONVENIOS (O)", "O", "Ativo"],
    ["CONVENIOS (P)", "P", "Ativo"],
    ["COPASA ASSOCIAÇÃO DE ASSISTÊN", "O", "Ativo"],
    ["DENTAL VIDAS (PARTICULAR)", "P", "Ativo"],
    ["DENTAL VIDAS 100% PLANO", "O", "Ativo"],
    ["FACIAL ESTETICA IEB/ORALDENTS FIDELIDADE", "P", "Ativo"],
    ["GV CLINICAS", "P", "Ativo"],
    ["IEB/ORALDENTS FIDELIDADE", "P", "Ativo"],
    ["INPAO", "O", "Inativo"],
    ["MAIS SAUDE", "P", "Ativo"],
    ["METLIFE", "O", "Inativo"],
    ["NOTA PROMISSORIA/BOLETO IEB", "P", "Ativo"],
    ["OAB", "C", "Ativo"],
    ["ODONTO EMPRESA", "O", "Inativo"],
    ["ODONTOPREV", "O", "Ativo"],
    ["PARTCULAR FACIAL ESTETICA", "P", "Ativo"],
    ["PARTICULAR", "P", "Ativo"],
    ["PARTICULAR STEPHANY GV", "P", "Ativo"],
    ["PLANODENT", "P", "Ativo"],
    ["PM MG", "O", "Ativo"],
    ["POUPA MEDIC", "P", "Ativo"],
    ["PREVDENTE", "O", "Inativo"],
    ["PROJETO EMPRESA", "P", "Inativo"],
    ["PROJETO ESCOLA", "P", "Ativo"],
    ["SAUDEX", "P", "Ativo"],
    ["SEETHUR - ACERTO NA CLINICA (ASSOCIADOS)", "P", "Ativo"],
    ["SEETHUR - OPERADORA", "O", "Ativo"],
    ["SELETRON", "C", "Ativo"],
    ["SINDICATO CACHOEIRINHA", "P", "Ativo"],
    ["SINDICATO MANHUACU - (ENVIAR)", "O", "Ativo"],
    ["SINDICATO MANHUACU - PARTICULAR", "P", "Ativo"],
    ["SORRISO", "O", "Inativo"],
    ["TODOS MANHUACU 2023", "P", "Ativo"],
    ["UNIODONTO AMPARO (CONVENIO P)", "P", "Ativo"],
    ["UPTIME", "C", "Ativo"],
    ["USI-CONVAÇO", "C", "Ativo"],
    ["USI-DELTA", "C", "Ativo"],
    ["USI-EBEC", "C", "Ativo"],
    ["USI-EMBASIL", "C", "Ativo"],
    ["USI-HARSKO", "C", "Ativo"],
    ["USI-SANKYU", "C", "Ativo"],
    ["VILA RICA FIDELIDADE", "P", "Ativo"],
  ];
  const realPlans: Record<string, Array<[string, boolean]>> = {
    "ABERTA SAUDE": [["Principal", false]],
    "aSEETHUR - Operadora": [["Principal", false]],
    "AUTO ESCOLA SUPER": [["Principal", false]],
    "BELO DENTE SAUDE MED ODONTOLOGIA LTD": [["Principal", false]],
    "BOLETO ES": [["Principal", false]],
    "BRASIL CREDCARD": [["Principal", false]],
    "CARTAO DE TODOS": [["Principal", false]],
    "CARTAO MULTI": [["Principal", false]],
    "CASU FAMILIA": [["Principal", false]],
    "CENIBRA CELULOSE NIPO-BRASILEIRA": [["Cenibra Celulose", true], ["Cenibra Logística", false]],
    "CIDCOM": [["Principal", false]],
    "CONVENIO - UNIMED": [["Principal", false]],
    "CONVENIO ADEFOM": [["Principal", false]],
    "CONVENIO ASSOCIADOS": [["Principal", false]],
    "CONVENIO BELO DENTE": [["Principal", false]],
    "CONVENIO BIOEXTRATUS": [["Principal", false]],
    "CONVENIO EM VIDA": [["Principal", false]],
    "CONVENIO FABRIL": [["Principal", false]],
    "CONVENIO FAMBACORD": [["Principal", false]],
    "CONVENIO HOSPERCARD": [["Principal", false]],
    "CONVENIO SINDICATO": [["Principal", false]],
    "CONVENIO SINDICATO MUNICIPAL": [["Principal", false]],
    "CONVENIO SINTRAM": [["Principal", false]],
    "CONVENIOS (C)": [["Principal", false]],
    "CONVENIOS (O)": [["Principal", false]],
    "CONVENIOS (P)": [["Principal", false]],
    "COPASA ASSOCIAÇÃO DE ASSISTÊN": [["Principal", true]],
    "DENTAL VIDAS (PARTICULAR)": [["Principal", false]],
    "DENTAL VIDAS 100% PLANO": [["Principal", true]],
    "FACIAL ESTETICA IEB/ORALDENTS FIDELIDADE": [["Principal", false]],
    "GV CLINICAS": [["Principal", false]],
    "IEB/ORALDENTS FIDELIDADE": [["Principal", false]],
    "INPAO": [["Principal", false]],
    "MAIS SAUDE": [["Principal", false]],
    "METLIFE": [["Principal", false], ["teste8", false]],
    "NOTA PROMISSORIA/BOLETO IEB": [["Principal", false]],
    "OAB": [["Principal", false]],
    "ODONTO EMPRESA": [["Principal", false]],
    "ODONTOPREV": [["Integral", true], ["Master", false]],
    "PARTCULAR FACIAL ESTETICA": [["Principal", false]],
    "PARTICULAR": [["Principal", true], ["Secundário", false]],
    "PARTICULAR STEPHANY GV": [["Principal", false]],
    "PLANODENT": [["Principal", false]],
    "PM MG": [["Principal", false]],
    "POUPA MEDIC": [["Principal", false]],
    "PREVDENTE": [["Principal", false]],
    "PROJETO EMPRESA": [["Principal", false]],
    "PROJETO ESCOLA": [["Principal", false]],
    "SAUDEX": [["Principal", false]],
    "SEETHUR - ACERTO NA CLINICA (ASSOCIADOS)": [["Principal", false]],
    "SEETHUR - OPERADORA": [["Principal", false]],
    "SELETRON": [["Principal", false]],
    "SINDICATO CACHOEIRINHA": [["Principal", false]],
    "SINDICATO MANHUACU - (ENVIAR)": [["Principal", false]],
    "SINDICATO MANHUACU - PARTICULAR": [["Principal", false]],
    "SORRISO": [["Principal", false]],
    "TODOS MANHUACU 2023": [["Principal", false]],
    "UNIODONTO AMPARO (CONVENIO P)": [["Principal", false]],
    "UPTIME": [["Principal", false]],
    "USI-CONVAÇO": [["Principal", false]],
    "USI-DELTA": [["Principal", false]],
    "USI-EBEC": [["Principal", false]],
    "USI-EMBASIL": [["Principal", false]],
    "USI-HARSKO": [["Principal", false]],
    "USI-SANKYU": [["Principal", false]],
    "VILA RICA FIDELIDADE": [["Principal", false]],
  };
  const existingAgreementNames = new Set((await prisma.agreement.findMany({ select: { name: true } })).map((a) => a.name));
  for (const [name, kind, status] of realAgreements) {
    if (!existingAgreementNames.has(name)) {
      await prisma.agreement.create({ data: { name, kind, status, value: 0 } });
      existingAgreementNames.add(name);
    }
  }
  for (const [name, plans] of Object.entries(realPlans)) {
    const agr = await prisma.agreement.findFirst({ where: { name } });
    if (!agr) continue;
    for (const [planName, principal] of plans) {
      const existing = await prisma.plan.findFirst({ where: { agreementId: agr.id, name: planName } });
      if (!existing) await prisma.plan.create({ data: { name: planName, principal, status: "Ativo", agreementId: agr.id } });
    }
  }
  for (const name of ["Caixa Geral", "Banco Conta Corrente", "Cartão de Crédito"]) {
    const existing = await prisma.financialAccount.findFirst({ where: { name, unitId: arcos.id } });
    if (!existing) await prisma.financialAccount.create({ data: { name, kind: "Conta", unitId: arcos.id } });
  }
  // Contas Essenciais (despesas) — 43 categorias reais do plano de contas.
  const CONTAS_ESSENCIAIS = [
    "Contabilidade",
    "Internet",
    "Energia Elétrica",
    "Aluguel",
    "Agua/Esgoto",
    "Manut. de Equipamentos - Mão de Obra",
    "Cestas de Serviços",
    "Empréstimo - Bancário",
    "Gastos com Dental Geral - s/ Luvas",
    "Gastos com Dental - Componentes IMPLANTE",
    "Gastos com Dental Ortodontia",
    "Salário - Gestor de Clínica",
    "Telefone Fixo",
    "Telefone Celular",
    "TV",
    "Vale Transporte - Funcionários (fixos)",
    "( Provisões/Mensalidade ) - 13 Salário, Férias, Rescisão Trabalhista",
    "FGTS",
    "Gastos com Dental Geral - Luvas",
    "Gastos com Dental - Boca Brackets",
    "Mensalidade Soft WebDental",
    "Correio",
    "Mototaxi",
    "Taxa da Maquina de Cartao de Credito",
    "Gastos com Dental - PINOS DE IMPLANTE",
    "CSLL",
    "IRPJ",
    "Retirada p/ Sócios_Lucro_da_Especialidade",
    "Salário - Diaristas",
    "CR Cartao Fidelidade - Clinicas",
    "Salário - Recepcionistas, TSBs, ASBs e Auxiliares (Fixas)",
    "INSS",
    "PIS",
    "COFINS",
    "ISSQN",
    "Retirada p/ Sócio_Lucro_Geral",
    "Manut. de Equipamentos - Peças",
    "CR - Impostos NF",
    "Creditos Judiciais",
    "Gastos com Radiologia em Geral",
    "CR - Aluguel do Sistema",
    "CR - SMS",
    "IPS",
  ];
  for (const name of CONTAS_ESSENCIAIS) {
    await prisma.expenseCategory.upsert({ where: { name }, update: {}, create: { name } });
  }
  // Contas internas da clínica (contas financeiras, sem dados bancários).
  for (const name of ["Clínica Geral", "Ortodontia", "Implantodontia", "Prótese"]) {
    const existing = await prisma.financialAccount.findFirst({ where: { name, unitId: arcos.id } });
    if (!existing) await prisma.financialAccount.create({ data: { name, kind: "Conta", unitId: arcos.id } });
  }
  const txs = [
    { kind: "Receita", description: "Recebimento tratamento - Maria Silva Exemplo", amount: 1250, payerPayee: "Maria Silva Exemplo", status: "Pago", off: -3 },
    { kind: "Receita", description: "Recebimento ortodontia - João Santos Exemplo", amount: 2200, payerPayee: "João Santos Exemplo", status: "Pago", off: -2 },
    { kind: "Receita", description: "Recebimento prótese - Patrícia Mendes Exemplo", amount: 1800, payerPayee: "Patrícia Mendes Exemplo", status: "Pendente", off: 12 },
    { kind: "Despesa", description: "Aluguel da clínica", amount: 3200, payerPayee: "Imobiliária Exemplo", status: "Pago", off: -1 },
    { kind: "Despesa", description: "Material odontológico", amount: 850, payerPayee: "Fornecedor Exemplo", status: "Pendente", off: 7 },
  ];
  for (const t of txs) await prisma.financialTransaction.create({ data: { kind: t.kind, description: t.description, amount: t.amount, payerPayee: t.payerPayee, status: t.status, dueDate: relDate(t.off), paidDate: t.status === "Pago" ? relDate(t.off) : null, unitId: arcos.id } });
  await prisma.installment.create({ data: { description: "Parcela tratamento - Maria Silva Exemplo", totalValue: 2500, remainingValue: 1250, dueDate: relDate(12), status: "Pendente", clientName: "Maria Silva Exemplo", kind: "Receber", unitId: arcos.id } });
  await prisma.installment.create({ data: { description: "Parcela fornecedor - Material", totalValue: 1700, remainingValue: 850, dueDate: relDate(7), status: "Pendente", supplierName: "Fornecedor Exemplo", kind: "Pagar", unitId: arcos.id } });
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
  ]) await prisma.document.create({ data: { ...d, clientId: clientRecs[0].id, unitId: arcos.id } });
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
  for (const p of pdv) await prisma.pdvAttendance.create({ data: { ...p, date: relDate(0), unitId: arcos.id } });
  await prisma.digitalSignature.create({ data: { documentTitle: "Contrato de Tratamento - Maria Silva Exemplo", signerName: "Maria Silva Exemplo", status: "Pendente" } });
  await prisma.messageTemplate.create({ data: { name: "Lembrete de consulta", content: "Olá! Lembramos sua consulta amanhã às {hora}.", context: "Agenda" } });
  await prisma.smsCampaign.create({ data: { name: "Campanha Dezembro 2026", message: "Promoção de avaliação gratuita em dezembro!", status: "Ativa" } });
  await prisma.invoice.create({ data: { number: "000001", clientName: "Maria Silva Exemplo", total: 1250, status: "Emitida", isBeta: true, unitId: arcos.id } });
  // Boletos de exemplo para o Dashboard Financeiro (3 parcelas canceladas, estrutura do levantamento)
  const boletos = [
    { number: "BOL-001", clientName: "Cliente Exemplo", total: 123.68, installment: "1/3", off: -28, billing: "Dentalvidas" },
    { number: "BOL-002", clientName: "Cliente Exemplo", total: 123.66, installment: "2/3", off: 2, billing: "Dentalvidas" },
    { number: "BOL-003", clientName: "Cliente Exemplo", total: 123.66, installment: "3/3", off: 33, billing: "Dentalvidas" },
  ];
  for (const b of boletos) await prisma.invoice.create({ data: { number: b.number, clientName: b.clientName, total: b.total, status: "Cancelado", isBeta: false, installment: b.installment, dueDate: relDate(b.off), billing: b.billing, unitId: arcos.id } });
  console.log("Seed concluído: gestao / Admin@123, 4 unidades, 150 procedimentos reais (tabela Particular Arcos), 67 convênios, 18 especialidades, clientes/agenda/financeiro/NPS/BI/PdV de exemplo.");
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
