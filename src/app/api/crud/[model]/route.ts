
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allowedUnitIds, getCurrentUnitId, getCurrentUser, isAdmin } from "@/lib/auth";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { sortBy } from "@/lib/sort";
import { apiError } from "@/lib/apiError";
import { SOURCE_BLOCKS, isScopedModel, isValidSourceBlock } from "@/lib/sourceBlocks";
import { maskCep, maskCpfCnpj, maskCro, maskPhone, onlyDigits } from "@/lib/masks";
// Whitelist: model slug -> prisma delegate name + searchable fields
const MODELS: Record<string, { delegate: string; search: string[]; unitScoped: boolean }> = {
  clients: { delegate: "client", search: ["name", "cpfCnpj", "email", "phone"], unitScoped: true },
  leads: { delegate: "lead", search: ["name", "phone", "origin"], unitScoped: true },
  professionals: { delegate: "professional", search: ["name", "cro"], unitScoped: true },
  specialties: { delegate: "specialty", search: ["name"], unitScoped: false },
  procedures: { delegate: "procedure", search: ["name", "category"], unitScoped: false },
  priceTables: { delegate: "priceTable", search: ["name", "procedureName"], unitScoped: false },
  packages: { delegate: "package", search: ["name"], unitScoped: false },
  evaluations: { delegate: "evaluation", search: ["name", "type"], unitScoped: false },
  agreements: { delegate: "agreement", search: ["name", "kind"], unitScoped: false },
  financialAccounts: { delegate: "financialAccount", search: ["name", "kind"], unitScoped: true },
  financialTransactions: { delegate: "financialTransaction", search: ["description", "payerPayee"], unitScoped: true },
  installments: { delegate: "installment", search: ["description", "clientName", "supplierName"], unitScoped: true },
  suppliers: { delegate: "supplier", search: ["name", "cnpj", "phone", "email"], unitScoped: false },
  manufacturers: { delegate: "manufacturer", search: ["name"], unitScoped: false },
  stockProducts: { delegate: "stockProduct", search: ["name", "code", "category"], unitScoped: true },
  stockSections: { delegate: "stockSection", search: ["name", "code"], unitScoped: true },
  stockMovements: { delegate: "stockMovement", search: ["productName", "reason"], unitScoped: true },
  documents: { delegate: "document", search: ["title", "kind"], unitScoped: true },
  documentTemplates: { delegate: "documentTemplate", search: ["name", "kind"], unitScoped: false },
  digitalSignatures: { delegate: "digitalSignature", search: ["documentTitle", "signerName"], unitScoped: false },
  messageTemplates: { delegate: "messageTemplate", search: ["name", "content"], unitScoped: false },
  smsCampaigns: { delegate: "smsCampaign", search: ["name"], unitScoped: false },
  invoices: { delegate: "invoice", search: ["number", "clientName"], unitScoped: true },
  appointments: { delegate: "appointment", search: ["time", "status", "procedureName"], unitScoped: true },
  chairs: { delegate: "chair", search: ["name"], unitScoped: true },
  users: { delegate: "user", search: ["username", "displayName"], unitScoped: false },
  units: { delegate: "unit", search: ["name"], unitScoped: false },
  plans: { delegate: "plan", search: ["name"], unitScoped: false },
  userProfiles: { delegate: "userProfile", search: ["name"], unitScoped: false },
  biIndicators: { delegate: "biIndicator", search: ["name", "groupName", "category"], unitScoped: false },
  biValues: { delegate: "biIndicatorValue", search: [], unitScoped: true },
  npsSurveys: { delegate: "npsSurvey", search: ["campaign"], unitScoped: true },
  npsResponses: { delegate: "npsResponse", search: ["participantName", "treatment", "professionalName"], unitScoped: false },
  pdvAttendances: { delegate: "pdvAttendance", search: ["patientName", "professionalName"], unitScoped: true },
  messageDispatches: { delegate: "messageDispatch", search: ["recipientName", "phone", "status"], unitScoped: true },
  auditLogs: { delegate: "auditLog", search: ["username", "action", "model"], unitScoped: true },
  loyaltyMovements: { delegate: "loyaltyMovement", search: ["clientName", "reason"], unitScoped: true },
  expenseCategories: { delegate: "expenseCategory", search: ["name"], unitScoped: false },
};
function delegateFor(model: string) {
  const cfg = MODELS[model];
  if (!cfg) return null;
  return { cfg, d: (prisma as unknown as Record<string, { findMany: Function; findUnique: Function; create: Function; update: Function; delete: Function; count: Function }>)[cfg.delegate] };
}
function sortableColumn(delegate: string, name: string) {
  return Prisma.dmmf.datamodel.models
    .find((m) => m.name.toLowerCase() === delegate.toLowerCase())
    ?.fields.find((f) => f.name === name && f.kind === "scalar" && name !== "passwordHash");
}
function normalizeDate(v: unknown): unknown {
  // O Prisma só aceita DateTime em ISO completo com fuso. As telas mandam
  // "2026-12-09" ou "2026-12-09T00:00:00" (sem Z) e a gravação falhava.
  if (typeof v !== "string") return v;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v}T00:00:00.000Z`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v)) return `${v}.000Z`;
  return v;
}
/** Usuário: a senha digitada vira hash; nunca grava nem devolve a senha pura. */
async function prepareUserPassword(model: string, body: Record<string, unknown>) {
  const password = body.password;
  delete body.password;
  if (model === "users" && typeof password === "string" && password) {
    body.passwordHash = await bcrypt.hash(password, 10);
  }
}
async function audit(user: SessionUser, action: string, model: string, recordId: unknown, unitId: unknown) {
  if (model === "auditLogs") return;
  await (prisma as unknown as { auditLog: { create: Function } }).auditLog.create({ data: { username: user.username, action, model, recordId: recordId ? String(recordId) : null, unitId: unitId ? String(unitId) : null } }).catch(() => null);
}
function stripSecrets<T extends Record<string, unknown>>(row: T): T {
  const { passwordHash: _ph, ...rest } = row as Record<string, unknown>;
  return rest as T;
}
function clean(body: Record<string, unknown>, allowNull = false): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) {
    if (k === "passwordHash" || k === "id" || k === "createdAt" || k === "updatedAt") continue;
    if (v === undefined) continue;
    // Só colunas: objeto viraria escrita aninhada do Prisma (ex.: unit.connect) e furaria a regra de unidade.
    if (typeof v === "object" && v !== null) continue;
    // No PUT, null limpa o campo de verdade; "" também vira null.
    if (v === null || v === "") { if (allowNull) out[k] = null; continue; }
    out[k] = normalizeDate(v);
  }
  return out;
}
function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
/**
 * Bloco de origem (separação de blocos): só os modelos com a coluna
 * aceitam `sourceBlock`, e só com um bloco conhecido daquela tabela —
 * valor inventado esconderia o registro de todas as telas.
 */
function sourceBlockError(model: string, body: Record<string, unknown>): string | null {
  if (!("sourceBlock" in body)) return null;
  if (!isScopedModel(model)) return "Bloco de origem inválido para este registro.";
  if (body.sourceBlock === null) return null;
  if (!isValidSourceBlock(model, body.sourceBlock)) return "Bloco de origem inválido para este registro.";
  return null;
}
type SessionUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
const NO_UNIT = "Sua conta não tem unidade vinculada. Fale com o administrador.";
/** Usuário comum só mexe em registro da unidade da sessão; administrador, também nos sem unidade. */
function isForeignUnit(user: SessionUser, rowUnitId: string | null, unitId: string | null): boolean {
  if (!isAdmin(user)) return !unitId || rowUnitId !== unitId;
  return Boolean(rowUnitId && unitId && rowUnitId !== unitId);
}
/** Unidades marcadas no cadastro do usuário; undefined = não enviado, mantém como está. */
function readUnitIds(model: string, raw: Record<string, unknown>): string[] | undefined {
  if (model !== "users" || !Array.isArray(raw.unitIds)) return undefined;
  return [...new Set(raw.unitIds.map(String))];
}
/** Usuários e unidades: só administrador grava (e lista usuários). */
const ADMIN_MODELS = new Set(["users", "units"]);
/**
 * Movimentação de estoque mexe no saldo do produto (pelo nome, na mesma
 * unidade): Entrada soma, Saída subtrai (sem ficar negativo) e Ajuste
 * define o saldo contado. `sign=-1` desfaz (excluir/editar).
 */
async function applyStockMovement(row: { productName?: unknown; kind?: unknown; quantity?: unknown; unitId?: unknown }, sign: 1 | -1) {
  const name = String(row.productName ?? "").trim();
  const qty = Number(row.quantity ?? 0);
  if (!name || !qty) return;
  const product = await prisma.stockProduct.findFirst({
    where: { name, ...(row.unitId ? { unitId: String(row.unitId) } : {}) },
  }).catch(() => null);
  if (!product) return;
  const kind = String(row.kind ?? "");
  const next = kind === "Ajuste" && sign === 1 ? qty
    : Math.max(0, product.quantity + sign * (kind === "Saída" ? -qty : qty));
  if (next !== product.quantity) {
    await prisma.stockProduct.update({ where: { id: product.id }, data: { quantity: next } }).catch(() => null);
  }
}
export async function GET(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  const { cfg, d } = found;
  if (model === "users" && !isAdmin(user)) return NextResponse.json({ error: "Sem permissão para listar usuários." }, { status: 403 });
  const q = req.nextUrl.searchParams.get("q") || "";
  const kind = req.nextUrl.searchParams.get("kind") || "";
  const category = req.nextUrl.searchParams.get("category") || "";
  const scope = req.nextUrl.searchParams.get("scope") || "";
  // `scope` só vale para modelos com a coluna sourceBlock e bloco conhecido;
  // qualquer outra coisa é erro explícito, não lista sem filtro disfarçada.
  if (scope && !isValidSourceBlock(model, scope)) {
    return NextResponse.json({ error: "Bloco inválido para esta lista." }, { status: 400 });
  }
  // Ordenação: só coluna da própria tabela. "unitNames" é montada depois da busca.
  const sort = req.nextUrl.searchParams.get("sort") || "";
  const dir = req.nextUrl.searchParams.get("dir") === "desc" ? "desc" : "asc";
  const column = sortableColumn(cfg.delegate, sort);
  const byUnits = model === "users" && sort === "unitNames";
  if (sort && !column && !byUnits) return NextResponse.json({ error: "Coluna inválida para ordenar." }, { status: 400 });
  const orderBy = column ? [{ [sort]: column.isRequired ? dir : { sort: dir, nulls: "last" } }, { id: "asc" }] : { createdAt: "desc" };
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || "1") || 1);
  const take = Math.min(500, Math.max(1, Number(req.nextUrl.searchParams.get("take") || "10") || 10));
  try {
    const unitId = cfg.unitScoped ? await getCurrentUnitId() : null;
    if (cfg.unitScoped && !unitId && !isAdmin(user)) return NextResponse.json({ error: NO_UNIT }, { status: 403 });
    const where: Record<string, unknown> = {};
    const allowed = allowedUnitIds(user);
    if (model === "units" && allowed) where.id = { in: allowed };
    // allUnits=1 (BI/NPS rankings): todas as unidades que o usuário pode ver
    // (administrador: todas; comum: só as vinculadas), nunca além disso.
    const allUnits = req.nextUrl.searchParams.get("allUnits") === "1";
    if (cfg.unitScoped && allUnits) {
      if (allowed) where.unitId = { in: allowed };
    } else if (unitId) where.unitId = unitId;
    if (q) {
      // Busca por CPF/telefone/CEP/CRO acha com ou sem pontuação: quem digita
      // só os dígitos encontra o registro gravado pontuado, e vice-versa.
      const digits = onlyDigits(q);
      const terms = [...new Set([q, ...(digits.length >= 3
        ? [digits, maskCpfCnpj(digits), maskPhone(digits), maskCep(digits), maskCro(q)]
        : [])].filter(Boolean))];
      where.OR = cfg.search.flatMap((f) => terms.map((t) => ({ [f]: { contains: t, mode: "insensitive" } })));
    }
    // Filtro exato por tipo (ex.: kind=Atestado na lista de atestados).
    if (kind) where.kind = kind;
    for (const f of ["status", "agreementId", "surveyId", "indicatorId", "campaignId", "clientName", "accountId", "professionalName", "origin", "groupName", "category", "sectionId", "recurrenceId"]) {
      const v = req.nextUrl.searchParams.get(f);
      if (v && sortableColumn(cfg.delegate, f)) where[f] = v;
    }
    for (const f of ["month", "year"]) {
      const v = req.nextUrl.searchParams.get(f);
      if (v && sortableColumn(cfg.delegate, f)) where[f] = Number(v);
    }
    if (category && ["stockProducts", "procedures"].includes(model)) where.category = category;
    // Separação de blocos: cada bloco lista só os seus registros. No bloco
    // principal entram também os antigos (sourceBlock nulo, de antes da
    // separação), para nenhum registro sumir da tela.
    if (scope && isScopedModel(model)) {
      where.AND = [
        scope === SOURCE_BLOCKS[model].principal
          ? { OR: [{ sourceBlock: scope }, { sourceBlock: null }] }
          : { sourceBlock: scope },
      ];
    }
    const [rows, total] = await Promise.all([
      d.findMany({ where, ...(byUnits ? {} : { take, skip: (page - 1) * take }), orderBy, ...(model === "users" ? { include: { profile: true, units: { include: { unit: true } } } } : {}) }),
      d.count({ where }),
    ]);
    if (model === "users") {
      const users = rows.map(({ profile, units, ...r }: Record<string, unknown> & { profile: SessionUser["profile"]; units: { unitId: string; unit: { name: string } }[] }) => ({
        ...stripSecrets(r),
        unitIds: units.map((u) => u.unitId),
        unitNames: isAdmin({ profile }) ? "Todas (administrador)" : units.map((u) => u.unit.name).sort().join(", ") || "Nenhuma",
      }));
      return NextResponse.json({ rows: byUnits ? sortBy(users, (u: { unitNames: string }) => u.unitNames, dir).slice((page - 1) * take, page * take) : users, total });
    }
    return NextResponse.json({ rows: rows.map((r: Record<string, unknown>) => stripSecrets(r)), total });
  } catch (e) { return apiError(e, `crud GET ${model}`); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  if (ADMIN_MODELS.has(model) && !isAdmin(user)) return NextResponse.json({ error: "Sem permissão para esta operação." }, { status: 403 });
  if (model === "auditLogs") return NextResponse.json({ error: "Auditoria é somente leitura." }, { status: 403 });
  const { cfg, d } = found;
  const raw = await req.json().catch(() => null);
  if (!isPlainObject(raw)) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  const body = clean(raw);
  const sbError = sourceBlockError(model, body);
  if (sbError) return NextResponse.json({ error: sbError }, { status: 400 });
  try {
    if (cfg.unitScoped) {
      // Unidade explícita e existente é respeitada (ex.: filial da captação);
      // senão vale a unidade selecionada na sessão.
      const explicit = typeof body.unitId === "string" ? body.unitId : null;
      const valid = explicit ? await prisma.unit.findUnique({ where: { id: explicit }, select: { id: true } }).catch(() => null) : null;
      const allowed = allowedUnitIds(user);
      if (valid && allowed && !allowed.includes(valid.id)) return NextResponse.json({ error: "Você não tem acesso a esta unidade." }, { status: 403 });
      body.unitId = valid?.id ?? (await getCurrentUnitId());
      if (!body.unitId && allowed) return NextResponse.json({ error: NO_UNIT }, { status: 403 });
      if (!body.unitId) delete body.unitId;
    }
    await prepareUserPassword(model, body);
    const unitIds = readUnitIds(model, raw);
    if (unitIds) body.units = { create: unitIds.map((unitId) => ({ unitId })) };
    const row = await d.create({ data: body });
    if (model === "stockMovements") await applyStockMovement(row, 1);
    await audit(user, "Criou", model, row.id, row.unitId ?? body.unitId);
    return NextResponse.json({ row: stripSecrets(row) });
  } catch (e) { return apiError(e, `crud ${model}`); }
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  if (ADMIN_MODELS.has(model) && !isAdmin(user)) return NextResponse.json({ error: "Sem permissão para esta operação." }, { status: 403 });
  if (model === "auditLogs") return NextResponse.json({ error: "Auditoria é somente leitura." }, { status: 403 });
  const { cfg, d } = found;
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Informe o registro a editar." }, { status: 400 });
  const raw = await req.json().catch(() => null);
  if (!isPlainObject(raw)) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  const body = clean(raw, true);
  delete body.unitId;
  const sbError = sourceBlockError(model, body);
  if (sbError) return NextResponse.json({ error: sbError }, { status: 400 });
  let existingRow: Record<string, unknown> | null = null;
  try {
    if (cfg.unitScoped || isScopedModel(model)) {
      const existing = await d.findUnique({ where: { id } });
      existingRow = existing;
      if (!existing) return NextResponse.json({ error: "Registro não encontrado. Ele pode já ter sido excluído." }, { status: 404 });
      if (cfg.unitScoped && isForeignUnit(user, existing.unitId, await getCurrentUnitId())) {
        return NextResponse.json({ error: "Este registro pertence a outra unidade." }, { status: 403 });
      }
      if (isScopedModel(model) && "sourceBlock" in body) {
        // O bloco de origem não muda na edição: registro de um bloco não
        // migra para outro. Registro antigo (nulo) editado no bloco
        // principal adota aquele bloco; limpar a origem não é permitido.
        if (existing.sourceBlock && body.sourceBlock !== existing.sourceBlock) {
          return NextResponse.json({ error: "Este registro pertence a outro bloco." }, { status: 403 });
        }
        if (!existing.sourceBlock && body.sourceBlock === null) delete body.sourceBlock;
      }
    }
    await prepareUserPassword(model, body);
    const unitIds = readUnitIds(model, raw);
    if (unitIds) body.units = { deleteMany: {}, create: unitIds.map((unitId) => ({ unitId })) };
    const row = await d.update({ where: { id }, data: body });
    await audit(user, "Editou", model, id, row.unitId);
    if (model === "stockMovements") {
      if (existingRow) await applyStockMovement(existingRow, -1);
      await applyStockMovement(row, 1);
    }
    return NextResponse.json({ row: stripSecrets(row) });
  } catch (e) { return apiError(e, `crud ${model}`); }
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  if (ADMIN_MODELS.has(model) && !isAdmin(user)) return NextResponse.json({ error: "Sem permissão para esta operação." }, { status: 403 });
  if (model === "auditLogs") return NextResponse.json({ error: "Auditoria é somente leitura." }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Informe o registro a excluir." }, { status: 400 });
  if (model === "users" && id === user.id) return NextResponse.json({ error: "Você não pode excluir o próprio usuário." }, { status: 400 });
  let existingRow: Record<string, unknown> | null = null;
  try {
    if (found.cfg.unitScoped) {
      const existing = await found.d.findUnique({ where: { id } });
      existingRow = existing;
      if (!existing) return NextResponse.json({ error: "Registro não encontrado. Ele pode já ter sido excluído." }, { status: 404 });
      if (isForeignUnit(user, existing.unitId, await getCurrentUnitId())) {
        return NextResponse.json({ error: "Este registro pertence a outra unidade." }, { status: 403 });
      }
    }
    await found.d.delete({ where: { id } });
    await audit(user, "Excluiu", model, id, existingRow?.unitId);
    if (model === "stockMovements" && existingRow) await applyStockMovement(existingRow, -1);
    return NextResponse.json({ ok: true });
  } catch (e) { return apiError(e, `crud ${model}`); }
}
