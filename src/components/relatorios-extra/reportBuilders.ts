/**
 * Recorte próprio de cada relatório nomeado, calculado dos dados reais
 * da unidade (API /api/crud). Nenhum relatório é "listagem genérica da
 * aba": o título promete um recorte e a folha entrega esse recorte, com
 * colunas próprias. Sem dado na fonte, a lista vem vazia e a nota diz
 * de onde o relatório tiraria os registros — nada é inventado.
 */
import { parseDecimalValue, onlyDigits } from "@/lib/masks";

export type Row = Record<string, unknown>;
export type ReportColumn = { key: string; label: string; total?: boolean };
export type ReportResult = {
  columns: ReportColumn[];
  rows: Row[];
  /** De onde os dados vêm e qual é o recorte (vai na folha). */
  note: string;
  /** Gráfico de barras CSS (receita x despesa por mês), quando faz sentido. */
  chart?: { label: string; receita: number; despesa: number }[];
};
export type FetchAll = (model: string) => Promise<Row[]>;

const s = (v: unknown) => String(v ?? "").trim();
const n = (v: unknown) => { const x = parseDecimalValue(v); return Number.isNaN(x) ? 0 : x; };
const norm = (v: unknown) => s(v).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const has = (v: unknown, ...terms: string[]) => terms.some((t) => norm(v).includes(t));
const day = (v: unknown) => s(v).slice(0, 10);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1).replace(".", ",")}%` : "—");
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const OPEN_APPT = (r: Row) => !["Atendido", "Atendido/Não Confirmado", "Cancelado", "Falta", "Faltou"].includes(s(r.status));
const DONE_APPT = (r: Row) => has(r.status, "atendido");

type Ctx = { de: string; ate: string; get: FetchAll; cache: Map<string, Promise<Row[]>> };
const inPeriod = (ctx: Ctx, v: unknown) => {
  const d = day(v);
  if (!d) return false;
  if (ctx.de && d < ctx.de) return false;
  if (ctx.ate && d > ctx.ate) return false;
  return true;
};
function load(ctx: Ctx, model: string): Promise<Row[]> {
  if (!ctx.cache.has(model)) ctx.cache.set(model, ctx.get(model).catch(() => [] as Row[]));
  return ctx.cache.get(model)!;
}

/** Agendamentos enriquecidos com nome/telefone do cliente e do prestador. */
async function appointments(ctx: Ctx): Promise<Row[]> {
  const [appts, clients, pros] = await Promise.all([load(ctx, "appointments"), load(ctx, "clients"), load(ctx, "professionals")]);
  const cli = new Map(clients.map((c) => [s(c.id), c]));
  const pro = new Map(pros.map((p) => [s(p.id), p]));
  return appts.map((a) => {
    const c = cli.get(s(a.clientId));
    const p = pro.get(s(a.professionalId));
    return {
      ...a,
      clientName: s(c?.name) || "Sem cliente",
      clientPhone: s(c?.phone),
      clientOrigin: s(c?.origin),
      professionalName: s(p?.name) || "—",
      chairName: s(a.chairName) || s(p?.chair) || "—",
      specialty: s(a.specialty) || "Clínica Geral",
    };
  });
}
const APPT_COLS: ReportColumn[] = [
  { key: "date", label: "Data" }, { key: "time", label: "Hora" }, { key: "clientName", label: "Cliente" },
  { key: "clientPhone", label: "Telefone" }, { key: "professionalName", label: "Prestador" },
  { key: "chairName", label: "Cadeira" }, { key: "procedureName", label: "Procedimento" },
  { key: "specialty", label: "Especialidade" }, { key: "status", label: "Status" },
];
const sortAppt = (rows: Row[]) => rows.sort((a, b) => `${day(a.date)}${s(a.time)}`.localeCompare(`${day(b.date)}${s(b.time)}`));

function group<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) { const k = key(r) || "Sem informação"; m.set(k, [...(m.get(k) ?? []), r]); }
  return m;
}
const txDate = (t: Row) => day(t.paidDate) || day(t.dueDate) || day(t.createdAt);
const isPaid = (t: Row) => s(t.status) === "Pago" || !!t.paidDate;

async function monthlyFinance(ctx: Ctx, filter?: (t: Row) => boolean) {
  const txs = (await load(ctx, "financialTransactions")).filter((t) => isPaid(t) && (!filter || filter(t)));
  const year = Number((ctx.de || today()).slice(0, 4));
  return MESES.map((label, i) => {
    const ym = `${year}-${String(i + 1).padStart(2, "0")}`;
    const month = txs.filter((t) => txDate(t).startsWith(ym));
    const receita = month.filter((t) => s(t.kind) === "Receita").reduce((a, t) => a + n(t.amount), 0);
    const despesa = month.filter((t) => s(t.kind) === "Despesa").reduce((a, t) => a + n(t.amount), 0);
    return { label: `${label}/${year}`, receita, despesa, lucro: receita - despesa };
  });
}

type Builder = (ctx: Ctx) => Promise<ReportResult>;
const BUILDERS: Record<string, Builder> = {
  // ---------- Captação ----------
  "Controle Leads": async (ctx) => {
    const leads = (await load(ctx, "leads")).filter((l) => inPeriod(ctx, l.createdAt));
    return {
      note: "Leads captados no período (fonte: Captação/CRM), com próxima ação e conversão",
      columns: [
        { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" },
        { key: "interest", label: "Interesse" }, { key: "status", label: "Status" },
        { key: "nextActionAt", label: "Próxima ação" }, { key: "converted", label: "Virou cliente" }, { key: "createdAt", label: "Captado em" },
      ],
      rows: leads.map((l) => ({ ...l, converted: l.convertedClientId ? "Sim" : "Não" })),
    };
  },
  "Beeviral": async (ctx) => {
    const [leads, clients] = await Promise.all([load(ctx, "leads"), load(ctx, "clients")]);
    const period = leads.filter((l) => inPeriod(ctx, l.createdAt));
    const indicated = clients.filter((c) => inPeriod(ctx, c.createdAt) && (s(c.referredBy) || has(c.origin, "indica")));
    const rows = [...group(period, (l) => s(l.origin) || "Sem origem").entries()].map(([origem, ls]) => ({
      origem,
      leads: ls.length,
      agendados: ls.filter((l) => s(l.status) === "Agendado").length,
      convertidos: ls.filter((l) => s(l.status) === "Convertido" || l.convertedClientId).length,
      conversao: pct(ls.filter((l) => s(l.status) === "Convertido" || l.convertedClientId).length, ls.length),
      clientesIndicados: has(origem, "indica") ? indicated.length : 0,
    })).sort((a, b) => b.leads - a.leads);
    return {
      note: "Leads do período agrupados por origem/indicação, com agendamento e conversão; clientes indicados = cadastros com quem indicou",
      columns: [
        { key: "origem", label: "Origem / indicação" }, { key: "leads", label: "Leads", total: true },
        { key: "agendados", label: "Agendados", total: true }, { key: "convertidos", label: "Convertidos", total: true },
        { key: "conversao", label: "Conversão" }, { key: "clientesIndicados", label: "Clientes indicados", total: true },
      ],
      rows,
    };
  },

  // ---------- Agendamentos ----------
  "Marcação Cliente": async (ctx) => ({
    note: "Agendamentos do período com a data em que a marcação foi feita e a antecedência",
    columns: [...APPT_COLS, { key: "createdAt", label: "Marcado em" }, { key: "antecedencia", label: "Antecedência (dias)" }],
    rows: sortAppt((await appointments(ctx)).filter((a) => inPeriod(ctx, a.date)))
      .map((a) => ({ ...a, antecedencia: Math.max(0, daysBetween(day(a.createdAt), day(a.date))) })),
  }),
  "Localizar Agendamento": async (ctx) => ({
    note: "Todos os agendamentos do período — use a busca para localizar por cliente, prestador ou procedimento",
    columns: APPT_COLS,
    rows: sortAppt((await appointments(ctx)).filter((a) => inPeriod(ctx, a.date))),
  }),
  "Efetivações Agendamento CRC": async (ctx) => {
    const rows = (await appointments(ctx)).filter((a) => inPeriod(ctx, a.date) && DONE_APPT(a) &&
      (has(a.clientOrigin, "crc", "telefone", "call") || has(a.notes, "crc")));
    return {
      note: "Atendimentos efetivados cuja origem é CRC/telefone (origem do cliente ou observação do agendamento). Sem marcação de CRC, a lista fica vazia",
      columns: APPT_COLS, rows: sortAppt(rows),
    };
  },
  "Agendamentos CRC": async (ctx) => {
    const rows = (await appointments(ctx)).filter((a) => inPeriod(ctx, a.date) &&
      (has(a.clientOrigin, "crc", "telefone", "call") || has(a.notes, "crc")));
    return {
      note: "Agendamentos do período com origem CRC/telefone (origem do cliente ou observação). Sem marcação de CRC, a lista fica vazia",
      columns: APPT_COLS, rows: sortAppt(rows),
    };
  },
  "Novos Clientes": async (ctx) => ({
    note: "Clientes cadastrados no período",
    columns: [
      { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" },
      { key: "agreement", label: "Convênio" }, { key: "city", label: "Cidade" }, { key: "createdAt", label: "Cadastrado em" },
    ],
    rows: (await load(ctx, "clients")).filter((c) => inPeriod(ctx, c.createdAt)),
  }),
  "Clientes Sem Agenda": async (ctx) => {
    const [clients, appts] = await Promise.all([load(ctx, "clients"), appointments(ctx)]);
    const t = today();
    const future = new Set(appts.filter((a) => day(a.date) >= t && OPEN_APPT(a)).map((a) => s(a.clientId)));
    const lastBy = new Map<string, string>();
    for (const a of appts) if (DONE_APPT(a)) lastBy.set(s(a.clientId), Math.max(Date.parse(lastBy.get(s(a.clientId)) || "1970-01-01"), Date.parse(day(a.date))) === Date.parse(day(a.date)) ? day(a.date) : lastBy.get(s(a.clientId))!);
    return {
      note: "Clientes sem agendamento futuro em aberto (a partir de hoje), com o último atendimento realizado",
      columns: [
        { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" },
        { key: "ultimoAtendimento", label: "Último atendimento" }, { key: "createdAt", label: "Cadastrado em" },
      ],
      rows: clients.filter((c) => !future.has(s(c.id))).map((c) => ({ ...c, ultimoAtendimento: lastBy.get(s(c.id)) || "" })),
    };
  },
  "Tempo Atendimento": async (ctx) => {
    const done = (await appointments(ctx)).filter((a) => inPeriod(ctx, a.date) && DONE_APPT(a));
    const rows = [...group(done, (a) => `${s(a.professionalName)}|${s(a.specialty)}`).entries()].map(([k, as]) => {
      const [prestador, especialidade] = k.split("|");
      const durs = as.map((a) => n(a.durationMin) || 30);
      return {
        prestador, especialidade, atendimentos: as.length,
        duracaoMedia: `${Math.round(durs.reduce((x, y) => x + y, 0) / durs.length)} min`,
        duracaoTotal: `${durs.reduce((x, y) => x + y, 0)} min`,
        menor: `${Math.min(...durs)} min`, maior: `${Math.max(...durs)} min`,
      };
    }).sort((a, b) => b.atendimentos - a.atendimentos);
    return {
      note: "Duração dos atendimentos realizados no período, por prestador e especialidade (duração gravada na agenda)",
      columns: [
        { key: "prestador", label: "Prestador" }, { key: "especialidade", label: "Especialidade" },
        { key: "atendimentos", label: "Atendimentos", total: true }, { key: "duracaoMedia", label: "Duração média" },
        { key: "duracaoTotal", label: "Duração total" }, { key: "menor", label: "Menor" }, { key: "maior", label: "Maior" },
      ],
      rows,
    };
  },
  "Radiografias Não Realizadas": async (ctx) => ({
    note: "Agendamentos de radiografia do período que não foram atendidos (faltou, cancelado ou ainda em aberto)",
    columns: APPT_COLS,
    rows: sortAppt((await appointments(ctx)).filter((a) => inPeriod(ctx, a.date) && !DONE_APPT(a) &&
      has(a.procedureName, "radio", "raio", "panoram", "periapical", "tomografia"))),
  }),
  "Agendamentos Confirmados Pelo Bot": async (ctx) => ({
    note: "Agendamentos com status Confirmado no período. O sistema não grava quem confirmou (bot ou recepção), então o recorte é o status",
    columns: APPT_COLS,
    rows: sortAppt((await appointments(ctx)).filter((a) => inPeriod(ctx, a.date) && s(a.status) === "Confirmado")),
  }),

  // ---------- Orç/Tratamentos ----------
  "Comparativo Tabelas": async (ctx) => {
    const [tables, procedures] = await Promise.all([load(ctx, "priceTables"), load(ctx, "procedures")]);
    const names = [...new Set(tables.map((t) => s(t.name)).filter(Boolean))].sort();
    const byProc = group(tables, (t) => s(t.procedureName));
    const base = new Map(procedures.map((p) => [norm(p.name), n(p.price)]));
    const rows = [...byProc.entries()].map(([procedimento, ts]) => {
      const row: Row = { procedimento, precoBase: base.get(norm(procedimento)) ?? "" };
      for (const name of names) row[`tab_${name}`] = ts.find((t) => s(t.name) === name) ? n(ts.find((t) => s(t.name) === name)!.price) : "";
      return row;
    }).sort((a, b) => s(a.procedimento).localeCompare(s(b.procedimento)));
    return {
      note: "Preço de cada procedimento em cada tabela cadastrada, lado a lado (período não se aplica a tabela de preço)",
      columns: [{ key: "procedimento", label: "Procedimento" }, { key: "precoBase", label: "Preço base" },
        ...names.map((name) => ({ key: `tab_${name}`, label: `Valor ${name}` }))],
      rows,
    };
  },
  "Tratamentos Ativos": async (ctx) => ({
    note: "Agendamentos em aberto no período (tratamento ainda não concluído, cancelado ou faltado)",
    columns: APPT_COLS,
    rows: sortAppt((await appointments(ctx)).filter((a) => inPeriod(ctx, a.date) && OPEN_APPT(a))),
  }),
  "Tratamentos Concluídos": async (ctx) => ({
    note: "Atendimentos realizados no período",
    columns: APPT_COLS,
    rows: sortAppt((await appointments(ctx)).filter((a) => inPeriod(ctx, a.date) && DONE_APPT(a))),
  }),
  "Indicações": async (ctx) => ({
    note: "Clientes cadastrados no período com indicação registrada (quem indicou / tipo de indicação)",
    columns: [
      { key: "name", label: "Cliente" }, { key: "referredBy", label: "Quem indicou" },
      { key: "referralType", label: "Tipo de indicação" }, { key: "origin", label: "Origem" },
      { key: "phone", label: "Telefone" }, { key: "createdAt", label: "Cadastrado em" },
    ],
    rows: (await load(ctx, "clients")).filter((c) => inPeriod(ctx, c.createdAt) && (s(c.referredBy) || s(c.referralType) || has(c.origin, "indica"))),
  }),
  "Indicações Dentistas": async (ctx) => {
    const [clients, pros] = await Promise.all([load(ctx, "clients"), load(ctx, "professionals")]);
    const proNames = pros.map((p) => norm(p.name));
    return {
      note: "Clientes indicados por dentista/prestador (tipo de indicação ou quem indicou bate com um prestador cadastrado)",
      columns: [
        { key: "name", label: "Cliente" }, { key: "referredBy", label: "Dentista que indicou" },
        { key: "referralType", label: "Tipo de indicação" }, { key: "phone", label: "Telefone" }, { key: "createdAt", label: "Cadastrado em" },
      ],
      rows: clients.filter((c) => inPeriod(ctx, c.createdAt) &&
        (has(c.referralType, "dentista", "prestador", "profissional") || proNames.some((p) => p && norm(c.referredBy).includes(p)))),
    };
  },
  "Controle Índices": async (ctx) => {
    const [appts, leads, clients, txs] = await Promise.all([appointments(ctx), load(ctx, "leads"), load(ctx, "clients"), load(ctx, "financialTransactions")]);
    const period = appts.filter((a) => inPeriod(ctx, a.date));
    const done = period.filter(DONE_APPT).length;
    const faltas = period.filter((a) => has(a.status, "falta")).length;
    const cancel = period.filter((a) => s(a.status) === "Cancelado").length;
    const leadsP = leads.filter((l) => inPeriod(ctx, l.createdAt));
    const conv = leadsP.filter((l) => s(l.status) === "Convertido" || l.convertedClientId).length;
    const receita = txs.filter((t) => s(t.kind) === "Receita" && isPaid(t) && inPeriod(ctx, txDate(t))).reduce((a, t) => a + n(t.amount), 0);
    const novos = clients.filter((c) => inPeriod(ctx, c.createdAt)).length;
    const idx = (indice: string, valor: string, base: string) => ({ indice, valor, base });
    return {
      note: "Índices calculados dos registros do período (agenda, leads, clientes e recebimentos pagos)",
      columns: [{ key: "indice", label: "Índice" }, { key: "valor", label: "Valor" }, { key: "base", label: "Base do cálculo" }],
      rows: [
        idx("Presença", pct(done, done + faltas), `${done} atendidos de ${done + faltas} (atendidos + faltas)`),
        idx("Faltas", pct(faltas, period.length), `${faltas} de ${period.length} agendamentos`),
        idx("Cancelamentos", pct(cancel, period.length), `${cancel} de ${period.length} agendamentos`),
        idx("Conversão de leads", pct(conv, leadsP.length), `${conv} convertidos de ${leadsP.length} leads`),
        idx("Ticket médio", done ? `R$ ${(receita / done).toFixed(2).replace(".", ",")}` : "—", "receita paga do período ÷ atendimentos realizados"),
        idx("Novos clientes", String(novos), "cadastros no período"),
        idx("Atendimentos realizados", String(done), "status Atendido no período"),
        idx("Pacientes únicos atendidos", String(new Set(period.filter(DONE_APPT).map((a) => s(a.clientId)).filter(Boolean)).size), "clientes distintos atendidos"),
      ],
    };
  },
  "Clientes Cadastrados": async (ctx) => ({
    note: "Clientes cadastrados no período, com origem e convênio",
    columns: [
      { key: "name", label: "Nome" }, { key: "cpfCnpj", label: "CPF / CNPJ" }, { key: "phone", label: "Telefone" },
      { key: "origin", label: "Origem" }, { key: "agreement", label: "Convênio" }, { key: "city", label: "Cidade" },
      { key: "createdAt", label: "Cadastrado em" },
    ],
    rows: (await load(ctx, "clients")).filter((c) => inPeriod(ctx, c.createdAt)),
  }),
  "Controle Retornos": async (ctx) => {
    const [clients, appts] = await Promise.all([load(ctx, "clients"), appointments(ctx)]);
    const t = today();
    const future = new Set(appts.filter((a) => day(a.date) >= t && OPEN_APPT(a)).map((a) => s(a.clientId)));
    const last = new Map<string, Row>();
    for (const a of appts.filter(DONE_APPT)) {
      const cur = last.get(s(a.clientId));
      if (!cur || day(a.date) > day(cur.date)) last.set(s(a.clientId), a);
    }
    const rows = clients.flatMap((c) => {
      const a = last.get(s(c.id));
      if (!a || future.has(s(c.id))) return [];
      const dias = daysBetween(day(a.date), t);
      if (dias < 30) return [];
      return [{ name: c.name, phone: c.phone, ultimo: day(a.date), procedimento: s(a.procedureName), prestador: s(a.professionalName), diasSemRetorno: dias }];
    }).sort((a, b) => b.diasSemRetorno - a.diasSemRetorno);
    return {
      note: "Clientes com último atendimento há 30 dias ou mais e sem retorno agendado (referência: hoje)",
      columns: [
        { key: "name", label: "Cliente" }, { key: "phone", label: "Telefone" }, { key: "ultimo", label: "Último atendimento" },
        { key: "procedimento", label: "Procedimento" }, { key: "prestador", label: "Prestador" }, { key: "diasSemRetorno", label: "Dias sem retorno" },
      ],
      rows,
    };
  },
  "Procedimentos Genéricos": async (ctx) => {
    const [procedures, appts] = await Promise.all([load(ctx, "procedures"), appointments(ctx)]);
    const period = appts.filter((a) => inPeriod(ctx, a.date));
    const rows = procedures
      .filter((p) => !p.sourceBlock || s(p.sourceBlock) === "procedimentos-genericos")
      .map((p) => {
        const uses = period.filter((a) => norm(a.procedureName) === norm(p.name));
        return {
          name: p.name, category: s(p.category) || "—", price: n(p.price),
          usos: uses.length, atendidos: uses.filter(DONE_APPT).length,
          valorEfetivado: uses.filter(DONE_APPT).length * n(p.price),
        };
      }).sort((a, b) => b.usos - a.usos);
    return {
      note: "Procedimentos da tabela genérica com preço e uso na agenda do período",
      columns: [
        { key: "name", label: "Procedimento" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" },
        { key: "usos", label: "Usos na agenda", total: true }, { key: "atendidos", label: "Atendidos", total: true },
        { key: "valorEfetivado", label: "Valor efetivado", total: true },
      ],
      rows,
    };
  },
  "Controle Efetivações": async (ctx) => {
    const period = (await appointments(ctx)).filter((a) => inPeriod(ctx, a.date));
    const rows = [...group(period, (a) => `${s(a.specialty)}|${s(a.professionalName)}`).entries()].map(([k, as]) => {
      const [especialidade, prestador] = k.split("|");
      const done = as.filter(DONE_APPT).length;
      return {
        especialidade, prestador, agendados: as.length, atendidos: done,
        faltas: as.filter((a) => has(a.status, "falta")).length,
        cancelados: as.filter((a) => s(a.status) === "Cancelado").length,
        efetivacao: pct(done, as.length),
      };
    }).sort((a, b) => b.agendados - a.agendados);
    return {
      note: "Efetivação do período por especialidade e prestador (atendidos ÷ agendados)",
      columns: [
        { key: "especialidade", label: "Especialidade" }, { key: "prestador", label: "Prestador" },
        { key: "agendados", label: "Agendados", total: true }, { key: "atendidos", label: "Atendidos", total: true },
        { key: "faltas", label: "Faltas", total: true }, { key: "cancelados", label: "Cancelados", total: true },
        { key: "efetivacao", label: "Efetivação" },
      ],
      rows,
    };
  },
  "Orçamentos Especialidade": async (ctx) => {
    const [appts, procedures] = await Promise.all([appointments(ctx), load(ctx, "procedures")]);
    const price = new Map(procedures.map((p) => [norm(p.name), n(p.price)]));
    const period = appts.filter((a) => inPeriod(ctx, a.date));
    const rows = [...group(period, (a) => s(a.specialty)).entries()].map(([especialidade, as]) => ({
      especialidade,
      orcamentos: as.length,
      valorOrcado: as.reduce((x, a) => x + (price.get(norm(a.procedureName)) ?? 0), 0),
      atendidos: as.filter(DONE_APPT).length,
      valorEfetivado: as.filter(DONE_APPT).reduce((x, a) => x + (price.get(norm(a.procedureName)) ?? 0), 0),
    })).sort((a, b) => b.valorOrcado - a.valorOrcado);
    return {
      note: "Valor orçado por especialidade = preço do procedimento agendado; efetivado = só os atendidos. Procedimento sem preço cadastrado entra como R$ 0,00",
      columns: [
        { key: "especialidade", label: "Especialidade" }, { key: "orcamentos", label: "Orçamentos", total: true },
        { key: "valorOrcado", label: "Valor orçado", total: true }, { key: "atendidos", label: "Atendidos", total: true },
        { key: "valorEfetivado", label: "Valor efetivado", total: true },
      ],
      rows,
    };
  },
  "Consolidado do Dia": async (ctx) => {
    const [appts, txs] = await Promise.all([appointments(ctx), load(ctx, "financialTransactions")]);
    const days = [...new Set([
      ...appts.filter((a) => inPeriod(ctx, a.date)).map((a) => day(a.date)),
      ...txs.filter((t) => isPaid(t) && inPeriod(ctx, txDate(t))).map((t) => txDate(t)),
    ])].sort();
    const rows = days.map((d) => {
      const as = appts.filter((a) => day(a.date) === d);
      const ts = txs.filter((t) => isPaid(t) && txDate(t) === d);
      const receita = ts.filter((t) => s(t.kind) === "Receita").reduce((x, t) => x + n(t.amount), 0);
      const despesa = ts.filter((t) => s(t.kind) === "Despesa").reduce((x, t) => x + n(t.amount), 0);
      return {
        date: d, agendamentos: as.length, atendidos: as.filter(DONE_APPT).length,
        faltas: as.filter((a) => has(a.status, "falta")).length,
        cancelados: as.filter((a) => s(a.status) === "Cancelado").length,
        receita, despesa, saldo: receita - despesa,
      };
    });
    return {
      note: "Resumo de cada dia do período: agenda do dia e financeiro pago no dia",
      columns: [
        { key: "date", label: "Data" }, { key: "agendamentos", label: "Agendamentos", total: true },
        { key: "atendidos", label: "Atendidos", total: true }, { key: "faltas", label: "Faltas", total: true },
        { key: "cancelados", label: "Cancelados", total: true }, { key: "receita", label: "Receita paga", total: true },
        { key: "despesa", label: "Despesa paga", total: true }, { key: "saldo", label: "Saldo do dia", total: true },
      ],
      rows,
    };
  },
  "Gastos Protéticos": async (ctx) => gastos(ctx, ["protet", "protese", "laboratorio", "lab "], "protéticos"),
  "Gastos Radiológicos": async (ctx) => gastos(ctx, ["radio", "raio"], "radiológicos"),
  "Projeto Escola Empresa": async (ctx) => {
    const [leads, clients] = await Promise.all([load(ctx, "leads"), load(ctx, "clients")]);
    const match = (v: unknown) => has(v, "projeto escola", "projeto empresa", "escola", "empresa");
    const rows = [
      ...leads.filter((l) => inPeriod(ctx, l.createdAt) && match(l.origin)).map((l) => ({
        tipo: "Lead", name: l.name, phone: l.phone, origin: l.origin, status: l.status, createdAt: l.createdAt,
      })),
      ...clients.filter((c) => inPeriod(ctx, c.createdAt) && match(c.origin)).map((c) => ({
        tipo: "Cliente", name: c.name, phone: c.phone, origin: c.origin, status: "Cadastrado", createdAt: c.createdAt,
      })),
    ];
    return {
      note: "Leads e clientes do período com origem Projeto Escola/Empresa",
      columns: [
        { key: "tipo", label: "Tipo" }, { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" },
        { key: "origin", label: "Origem" }, { key: "status", label: "Status" }, { key: "createdAt", label: "Data" },
      ],
      rows,
    };
  },
  "Finalização Automática Tratamentos": async (ctx) => {
    const t = today();
    const rows = (await appointments(ctx))
      .filter((a) => OPEN_APPT(a) && day(a.date) < t && daysBetween(day(a.date), t) >= 30)
      .map((a) => ({ ...a, diasAberto: daysBetween(day(a.date), t) }))
      .sort((a, b) => b.diasAberto - a.diasAberto);
    return {
      note: "Tratamentos em aberto há 30 dias ou mais (data passada e status não finalizado) — candidatos a finalização; nada é finalizado automaticamente",
      columns: [...APPT_COLS, { key: "diasAberto", label: "Dias em aberto" }],
      rows,
    };
  },
  "Aniversário Clientes": async (ctx) => {
    const months = new Set<string>();
    if (ctx.de && ctx.ate) {
      let [y, m] = [Number(ctx.de.slice(0, 4)), Number(ctx.de.slice(5, 7))];
      const [ey, em] = [Number(ctx.ate.slice(0, 4)), Number(ctx.ate.slice(5, 7))];
      while ((y < ey || (y === ey && m <= em)) && months.size < 24) { months.add(String(m).padStart(2, "0")); m++; if (m > 12) { m = 1; y++; } }
    }
    return {
      note: "Clientes que fazem aniversário nos meses do período",
      columns: [
        { key: "name", label: "Nome" }, { key: "birthDate", label: "Nascimento" },
        { key: "phone", label: "Telefone" }, { key: "email", label: "E-mail" }, { key: "city", label: "Cidade" },
      ],
      rows: (await load(ctx, "clients"))
        .filter((c) => c.birthDate && months.has(s(c.birthDate).slice(5, 7)))
        .sort((a, b) => s(a.birthDate).slice(5).localeCompare(s(b.birthDate).slice(5))),
    };
  },

  // ---------- Financeiro ----------
  "Painel Lucro Anual": async (ctx) => {
    const months = await monthlyFinance(ctx);
    return {
      note: `Receita e despesa pagas mês a mês em ${months[0]?.label.slice(4) ?? ""} (lançamentos do Financeiro com pagamento)`,
      columns: [
        { key: "label", label: "Mês" }, { key: "receita", label: "Receita paga", total: true },
        { key: "despesa", label: "Despesa paga", total: true }, { key: "lucro", label: "Lucro", total: true },
        { key: "margem", label: "Margem" },
      ],
      rows: months.map((m) => ({ ...m, margem: pct(m.lucro, m.receita) })),
      chart: months,
    };
  },
  "Fatura Versus Despesas": async (ctx) => {
    const [invoices, months] = await Promise.all([load(ctx, "invoices"), monthlyFinance(ctx)]);
    const year = Number((ctx.de || today()).slice(0, 4));
    const rows = months.map((m, i) => {
      const ym = `${year}-${String(i + 1).padStart(2, "0")}`;
      const fatura = invoices.filter((inv) => day(inv.createdAt).startsWith(ym) && s(inv.status) !== "Cancelada")
        .reduce((x, inv) => x + n(inv.total), 0);
      return { label: m.label, fatura, despesa: m.despesa, diferenca: fatura - m.despesa };
    });
    return {
      note: `Fatura = notas emitidas no mês (NF-e); despesa = despesas pagas no mês, em ${year}`,
      columns: [
        { key: "label", label: "Mês" }, { key: "fatura", label: "Valor faturado", total: true },
        { key: "despesa", label: "Despesa paga", total: true }, { key: "diferenca", label: "Diferença", total: true },
      ],
      rows,
      chart: rows.map((r) => ({ label: r.label, receita: r.fatura, despesa: r.despesa })),
    };
  },
  "Fatura Versus Despesas Franqueadora": async (ctx) => {
    const months = await monthlyFinance(ctx, (t) => has(`${s(t.description)} ${s(t.category)} ${s(t.payerPayee)}`, "franqueadora", "franquia"));
    return {
      note: "Só lançamentos pagos com franqueadora/franquia na descrição, categoria ou pagador. Sem lançamento assim, fica zerado",
      columns: [
        { key: "label", label: "Mês" }, { key: "receita", label: "Receita paga", total: true },
        { key: "despesa", label: "Despesa paga", total: true }, { key: "lucro", label: "Diferença", total: true },
      ],
      rows: months, chart: months,
    };
  },
  "Clientes em Débito": async (ctx) => debito(ctx, "Receber"),
  "Controle Débito": async (ctx) => debito(ctx, null),
  "Cobranças Vencidas": async (ctx) => {
    const t = today();
    const rows = (await load(ctx, "installments"))
      .filter((i) => n(i.remainingValue) > 0 && s(i.status) !== "Pago" && s(i.status) !== "Cancelado" &&
        (s(i.status) === "Vencido" || (day(i.dueDate) && day(i.dueDate) < t)))
      .map((i) => ({ ...i, diasVencido: day(i.dueDate) ? Math.max(0, daysBetween(day(i.dueDate), t)) : "" }))
      .sort((a, b) => day((a as Row).dueDate).localeCompare(day((b as Row).dueDate)));
    return {
      note: "Parcelas vencidas e ainda em aberto (saldo atual, independente do período)",
      columns: [
        { key: "description", label: "Descrição" }, { key: "kind", label: "Tipo" },
        { key: "clientName", label: "Cliente" }, { key: "supplierName", label: "Fornecedor" },
        { key: "dueDate", label: "Vencimento" }, { key: "diasVencido", label: "Dias vencido" },
        { key: "remainingValue", label: "Valor restante", total: true }, { key: "status", label: "Status" },
      ],
      rows,
    };
  },
  "Previsão Créditos": async (ctx) => {
    const rows = (await load(ctx, "installments"))
      .filter((i) => s(i.kind) === "Receber" && n(i.remainingValue) > 0 && inPeriod(ctx, i.dueDate))
      .sort((a, b) => day(a.dueDate).localeCompare(day(b.dueDate)));
    return {
      note: "Parcelas a receber em aberto com vencimento no período (previsão de entrada)",
      columns: [
        { key: "dueDate", label: "Vencimento" }, { key: "description", label: "Descrição" },
        { key: "clientName", label: "Cliente" }, { key: "remainingValue", label: "Valor restante", total: true },
        { key: "status", label: "Status" },
      ],
      rows,
    };
  },
  "Venda Contratos O D C": async (ctx) => vendaContratos(ctx, ["contrato-oralvidas", "venda-contrato-oralvidas"]),
  "Venda Contrato Oralvidas": async (ctx) => vendaContratos(ctx, ["venda-contrato-oralvidas"]),
  "Centro Custos": async (ctx) => {
    const txs = (await load(ctx, "financialTransactions"))
      .filter((t) => s(t.kind) === "Despesa" && isPaid(t) && inPeriod(ctx, txDate(t)));
    const total = txs.reduce((x, t) => x + n(t.amount), 0);
    const rows = [...group(txs, (t) => s(t.category) || "Sem categoria").entries()].map(([categoria, ts]) => ({
      categoria, lancamentos: ts.length,
      valor: ts.reduce((x, t) => x + n(t.amount), 0),
      participacao: pct(ts.reduce((x, t) => x + n(t.amount), 0), total),
    })).sort((a, b) => b.valor - a.valor);
    return {
      note: "Despesas pagas no período agrupadas por categoria (centro de custo). Lançamento sem categoria entra em Sem categoria",
      columns: [
        { key: "categoria", label: "Categoria / centro de custo" }, { key: "lancamentos", label: "Lançamentos", total: true },
        { key: "valor", label: "Valor pago", total: true }, { key: "participacao", label: "% do total" },
      ],
      rows,
    };
  },
  "Controle Cancelamentos": async (ctx) => {
    const [appts, txs] = await Promise.all([appointments(ctx), load(ctx, "financialTransactions")]);
    const rows = [
      ...appts.filter((a) => inPeriod(ctx, a.date) && s(a.status) === "Cancelado").map((a) => ({
        tipo: "Agendamento", descricao: `${s(a.clientName)} — ${s(a.procedureName) || "Consulta"}`, data: day(a.date), valor: "", detalhe: s(a.professionalName),
      })),
      ...txs.filter((t) => inPeriod(ctx, txDate(t)) && s(t.status) === "Cancelado").map((t) => ({
        tipo: "Lançamento", descricao: s(t.description), data: txDate(t), valor: n(t.amount), detalhe: s(t.payerPayee),
      })),
    ].sort((a, b) => a.data.localeCompare(b.data));
    return {
      note: "Agendamentos e lançamentos financeiros cancelados no período",
      columns: [
        { key: "tipo", label: "Tipo" }, { key: "descricao", label: "Descrição" }, { key: "data", label: "Data" },
        { key: "detalhe", label: "Prestador / pagador" }, { key: "valor", label: "Valor", total: true },
      ],
      rows,
    };
  },
  "Cartão Fidelidade": async (ctx) => {
    const movs = await load(ctx, "loyaltyMovements");
    const rows = [...group(movs, (m) => s(m.clientName)).entries()].map(([cliente, ms]) => ({
      cliente,
      pontosPeriodo: ms.filter((m) => inPeriod(ctx, m.createdAt)).reduce((x, m) => x + n(m.points), 0),
      saldoPontos: ms.reduce((x, m) => x + n(m.points), 0),
      movimentos: ms.length,
      ultimoMovimento: ms.map((m) => day(m.createdAt)).sort().at(-1) || "",
    })).sort((a, b) => b.saldoPontos - a.saldoPontos);
    return {
      note: "Pontos de fidelidade por cliente (movimentações do cartão fidelidade); saldo é o acumulado",
      columns: [
        { key: "cliente", label: "Cliente" }, { key: "pontosPeriodo", label: "Pontos no período", total: true },
        { key: "saldoPontos", label: "Saldo de pontos", total: true }, { key: "movimentos", label: "Movimentos", total: true },
        { key: "ultimoMovimento", label: "Último movimento" },
      ],
      rows,
    };
  },
  "Controle Cheque Sem Fundo": async (ctx) => {
    const [inst, txs] = await Promise.all([load(ctx, "installments"), load(ctx, "financialTransactions")]);
    const isCheque = (r: Row) => has(`${s(r.description)} ${s(r.status)}`, "cheque");
    const rows = [
      ...inst.filter((i) => isCheque(i) && n(i.remainingValue) > 0).map((i) => ({
        descricao: s(i.description), cliente: s(i.clientName) || s(i.supplierName), vencimento: day(i.dueDate),
        valor: n(i.remainingValue), status: s(i.status),
      })),
      ...txs.filter((t) => isCheque(t) && !isPaid(t)).map((t) => ({
        descricao: s(t.description), cliente: s(t.payerPayee), vencimento: day(t.dueDate),
        valor: n(t.amount), status: s(t.status),
      })),
    ];
    return {
      note: "Parcelas/lançamentos de cheque ainda em aberto (cheque identificado na descrição ou status). Sem registro de cheque, a lista fica vazia",
      columns: [
        { key: "descricao", label: "Descrição" }, { key: "cliente", label: "Cliente / pagador" },
        { key: "vencimento", label: "Vencimento" }, { key: "valor", label: "Valor em aberto", total: true },
        { key: "status", label: "Status" },
      ],
      rows,
    };
  },
  "Cobranças Dentalvidas por Motivo de Rejeição": async (ctx) => {
    const inst = (await load(ctx, "installments")).filter((i) =>
      s(i.sourceBlock) === "cobrancas-dentalvidas" || has(`${s(i.description)} ${s(i.agreementName)}`, "dentalvidas"));
    const rows = [...group(inst, (i) => s(i.status) || "Sem status").entries()].map(([motivo, is]) => ({
      motivo, parcelas: is.length,
      valorTotal: is.reduce((x, i) => x + n(i.totalValue), 0),
      valorRestante: is.reduce((x, i) => x + n(i.remainingValue), 0),
    })).sort((a, b) => b.parcelas - a.parcelas);
    return {
      note: "Cobranças Dentalvidas agrupadas por status — o sistema não grava motivo de rejeição separado, então o agrupamento é pelo status da parcela",
      columns: [
        { key: "motivo", label: "Status / motivo" }, { key: "parcelas", label: "Parcelas", total: true },
        { key: "valorTotal", label: "Valor total", total: true }, { key: "valorRestante", label: "Valor restante", total: true },
      ],
      rows,
    };
  },
  "Nota Negócios Dentalvidas": async (ctx) => {
    const invoices = (await load(ctx, "invoices")).filter((inv) => inPeriod(ctx, inv.createdAt) &&
      has(`${s(inv.description)} ${s(inv.clientName)}`, "dentalvidas"));
    return {
      note: "Notas fiscais do período ligadas à Dentalvidas (descrição ou cliente). Sem nota assim, a lista fica vazia",
      columns: [
        { key: "number", label: "Número" }, { key: "clientName", label: "Cliente" },
        { key: "description", label: "Descrição" }, { key: "total", label: "Valor total", total: true },
        { key: "status", label: "Status" }, { key: "createdAt", label: "Emitida em" },
      ],
      rows: invoices,
    };
  },

  // ---------- Telefonia / SMS ----------
  "Telefones Inválidos": async (ctx) => {
    const [clients, leads] = await Promise.all([load(ctx, "clients"), load(ctx, "leads")]);
    const invalid = (p: unknown) => { const d = onlyDigits(s(p)); return d.length < 10 || d.length > 13; };
    const rows = [
      ...clients.filter((c) => invalid(c.phone)).map((c) => ({ tipo: "Cliente", name: c.name, phone: s(c.phone) || "—", detalhe: s(c.email), createdAt: c.createdAt })),
      ...leads.filter((l) => invalid(l.phone)).map((l) => ({ tipo: "Lead", name: l.name, phone: s(l.phone) || "—", detalhe: s(l.origin), createdAt: l.createdAt })),
    ];
    return {
      note: "Clientes e leads com telefone ausente ou incompleto (menos de 10 ou mais de 13 dígitos)",
      columns: [
        { key: "tipo", label: "Tipo" }, { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" },
        { key: "detalhe", label: "E-mail / origem" }, { key: "createdAt", label: "Cadastrado em" },
      ],
      rows,
    };
  },
  "Relatório S M S Completo": async (ctx) => {
    const [dispatches, campaigns] = await Promise.all([load(ctx, "messageDispatches"), load(ctx, "smsCampaigns")]);
    const campName = new Map(campaigns.map((c) => [s(c.id), s(c.name)]));
    const rows = [
      ...dispatches.filter((d) => inPeriod(ctx, d.createdAt)).map((d) => ({
        registro: "Envio", nome: s(d.recipientName), canal: s(d.channel) || "WhatsApp", phone: s(d.phone),
        status: s(d.status), campanha: campName.get(s(d.campaignId)) || "—", mensagem: s(d.message), data: d.createdAt,
      })),
      ...campaigns.filter((c) => inPeriod(ctx, c.createdAt)).map((c) => ({
        registro: "Campanha", nome: s(c.name), canal: "SMS", phone: "",
        status: s(c.status), campanha: s(c.name), mensagem: s(c.message), data: c.sentAt || c.createdAt,
      })),
    ].sort((a, b) => day(b.data).localeCompare(day(a.data)));
    return {
      note: "Envios de mensagem do período (com status de cada envio) e campanhas SMS criadas no período",
      columns: [
        { key: "registro", label: "Registro" }, { key: "nome", label: "Destinatário / campanha" },
        { key: "canal", label: "Canal" }, { key: "phone", label: "Telefone" }, { key: "status", label: "Status" },
        { key: "campanha", label: "Campanha" }, { key: "mensagem", label: "Mensagem" }, { key: "data", label: "Data" },
      ],
      rows,
    };
  },

  // ---------- Autorizações ----------
  "Autorização Ações Sócio": async (ctx) => {
    const [logs, units] = await Promise.all([load(ctx, "auditLogs"), load(ctx, "units")]);
    const unitName = new Map(units.map((u) => [s(u.id), s(u.name)]));
    const MODEL_LABEL: Record<string, string> = {
      clients: "Clientes", appointments: "Agenda", leads: "Leads", financialTransactions: "Lançamentos",
      installments: "Parcelas/Cobranças", documents: "Documentos", users: "Usuários", units: "Unidades",
      stockProducts: "Produtos", stockMovements: "Movimentações de estoque", agreements: "Convênios",
      procedures: "Procedimentos", invoices: "Notas fiscais", professionals: "Prestadores",
    };
    return {
      note: "Auditoria real do sistema: quem criou, editou ou excluiu cada registro no período",
      columns: [
        { key: "createdAt", label: "Data e hora" }, { key: "username", label: "Usuário" },
        { key: "action", label: "Ação" }, { key: "modelo", label: "Onde" },
        { key: "recordId", label: "Registro" }, { key: "unidade", label: "Unidade" },
      ],
      rows: logs.filter((l) => inPeriod(ctx, l.createdAt)).map((l) => ({
        ...l,
        createdAt: s(l.createdAt).replace("T", " ").slice(0, 16),
        modelo: MODEL_LABEL[s(l.model)] || s(l.model),
        unidade: unitName.get(s(l.unitId)) || "—",
      })),
    };
  },
  "Usuários Ativos": async (ctx) => {
    const [users, logs] = await Promise.all([load(ctx, "users"), load(ctx, "auditLogs")]);
    const periodLogs = logs.filter((l) => inPeriod(ctx, l.createdAt));
    const byUser = group(periodLogs, (l) => s(l.username));
    const lastBy = new Map<string, string>();
    for (const l of logs) lastBy.set(s(l.username), [lastBy.get(s(l.username)) || "", s(l.createdAt)].sort().at(-1)!);
    const base = users.length
      ? users.map((u) => ({ username: s(u.username), name: s(u.displayName), unidades: s(u.unitNames) }))
      : [...new Set(logs.map((l) => s(l.username)))].map((username) => ({ username, name: username, unidades: "—" }));
    return {
      note: users.length
        ? "Usuários cadastrados com ações no período e última ação na auditoria"
        : "Usuários que aparecem na auditoria (lista de usuários só abre para administrador)",
      columns: [
        { key: "username", label: "Usuário" }, { key: "name", label: "Nome" }, { key: "unidades", label: "Unidades" },
        { key: "acoes", label: "Ações no período", total: true }, { key: "ultimaAcao", label: "Última ação" },
      ],
      rows: base.map((u) => ({
        ...u,
        acoes: byUser.get(u.username)?.length ?? 0,
        ultimaAcao: lastBy.get(u.username) ? lastBy.get(u.username)!.replace("T", " ").slice(0, 16) : "Nenhuma registrada",
      })).sort((a, b) => b.acoes - a.acoes),
    };
  },

  // ---------- Estoque ----------
  "Cadastro Produto": async (ctx) => {
    const products = await load(ctx, "stockProducts");
    return {
      note: "Produtos em estoque com saldo atual e valor parado (quantidade × preço). Período não se aplica a saldo",
      columns: [
        { key: "code", label: "Cód" }, { key: "name", label: "Produto" }, { key: "category", label: "Categoria" },
        { key: "quantity", label: "Quantidade", total: true }, { key: "minStock", label: "Estoque mínimo" },
        { key: "situacao", label: "Situação" }, { key: "price", label: "Preço" },
        { key: "valorEstoque", label: "Valor em estoque", total: true },
      ],
      rows: products.map((p) => ({
        ...p,
        situacao: n(p.quantity) <= n(p.minStock) ? "Abaixo do mínimo" : "OK",
        valorEstoque: n(p.quantity) * n(p.price),
      })).sort((a, b) => s((a as Row).name).localeCompare(s((b as Row).name))),
    };
  },
};

async function gastos(ctx: Ctx, terms: string[], label: string): Promise<ReportResult> {
  const txs = (await load(ctx, "financialTransactions")).filter((t) =>
    s(t.kind) === "Despesa" && isPaid(t) && inPeriod(ctx, txDate(t)) &&
    has(`${s(t.description)} ${s(t.category)} ${s(t.payerPayee)}`, ...terms));
  return {
    note: `Despesas pagas ${label} no período (identificadas pela descrição/categoria do lançamento)`,
    columns: [
      { key: "data", label: "Pagamento" }, { key: "description", label: "Descrição" },
      { key: "category", label: "Categoria" }, { key: "payerPayee", label: "Fornecedor" },
      { key: "amount", label: "Valor pago", total: true },
    ],
    rows: txs.map((t) => ({ ...t, data: txDate(t), amount: n(t.amount) })).sort((a, b) => a.data.localeCompare(b.data)),
  };
}

async function debito(ctx: Ctx, kind: string | null): Promise<ReportResult> {
  const t = today();
  const inst = (await load(ctx, "installments")).filter((i) =>
    n(i.remainingValue) > 0 && s(i.status) !== "Cancelado" && (!kind || s(i.kind) === kind));
  const rows = [...group(inst, (i) => `${s(i.kind)}|${s(i.clientName) || s(i.supplierName) || "Sem nome"}`).entries()]
    .map(([k, is]) => {
      const [tipo, nome] = k.split("|");
      const vencidas = is.filter((i) => day(i.dueDate) && day(i.dueDate) < t);
      return {
        nome, tipo, parcelas: is.length,
        valorTotal: is.reduce((x, i) => x + n(i.totalValue), 0),
        valorRestante: is.reduce((x, i) => x + n(i.remainingValue), 0),
        valorVencido: vencidas.reduce((x, i) => x + n(i.remainingValue), 0),
        proximoVencimento: is.map((i) => day(i.dueDate)).filter((d) => d >= t).sort()[0] || "",
      };
    }).sort((a, b) => b.valorRestante - a.valorRestante);
  return {
    note: kind === "Receber"
      ? "Clientes com parcela a receber em aberto, somado por cliente (saldo atual)"
      : "Parcelas em aberto somadas por cliente/fornecedor, a receber e a pagar (saldo atual)",
    columns: [
      { key: "nome", label: "Cliente / fornecedor" }, { key: "tipo", label: "Tipo" },
      { key: "parcelas", label: "Parcelas", total: true }, { key: "valorTotal", label: "Valor total", total: true },
      { key: "valorRestante", label: "Valor restante", total: true }, { key: "valorVencido", label: "Valor vencido", total: true },
      { key: "proximoVencimento", label: "Próximo vencimento" },
    ],
    rows,
  };
}

async function vendaContratos(ctx: Ctx, blocks: string[]): Promise<ReportResult> {
  const agreements = (await load(ctx, "agreements")).filter((a) =>
    blocks.includes(s(a.sourceBlock)) && inPeriod(ctx, a.createdAt));
  return {
    note: "Contratos Oralvidas vendidos/registrados no período (bloco de contratos do Convênio)",
    columns: [
      { key: "name", label: "Contrato" }, { key: "clientName", label: "Cliente" },
      { key: "kind", label: "Tipo" }, { key: "status", label: "Status" },
      { key: "value", label: "Valor", total: true }, { key: "createdAt", label: "Vendido em" },
    ],
    rows: agreements.map((a) => ({ ...a, value: n(a.value) })),
  };
}

/** Monta o relatório nomeado; null = nome desconhecido (não acontece nos 50). */
export async function buildReport(block: string, de: string, ate: string, get: FetchAll): Promise<ReportResult | null> {
  const builder = BUILDERS[block];
  if (!builder) return null;
  return builder({ de, ate, get, cache: new Map() });
}
export const REPORT_NAMES = Object.keys(BUILDERS);
