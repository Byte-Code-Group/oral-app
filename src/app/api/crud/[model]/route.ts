
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUnitId, getCurrentUser } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { apiError } from "@/lib/apiError";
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
  suppliers: { delegate: "supplier", search: ["name"], unitScoped: false },
  manufacturers: { delegate: "manufacturer", search: ["name"], unitScoped: false },
  stockProducts: { delegate: "stockProduct", search: ["name", "code", "category"], unitScoped: true },
  stockSections: { delegate: "stockSection", search: ["name", "code"], unitScoped: true },
  stockMovements: { delegate: "stockMovement", search: ["productName", "reason"], unitScoped: true },
  documents: { delegate: "document", search: ["title", "kind"], unitScoped: false },
  documentTemplates: { delegate: "documentTemplate", search: ["name", "kind"], unitScoped: false },
  digitalSignatures: { delegate: "digitalSignature", search: ["documentTitle", "signerName"], unitScoped: false },
  messageTemplates: { delegate: "messageTemplate", search: ["name", "content"], unitScoped: false },
  smsCampaigns: { delegate: "smsCampaign", search: ["name"], unitScoped: false },
  invoices: { delegate: "invoice", search: ["number", "clientName"], unitScoped: false },
  appointments: { delegate: "appointment", search: ["time", "status", "procedureName"], unitScoped: true },
  chairs: { delegate: "chair", search: ["name"], unitScoped: true },
  users: { delegate: "user", search: ["username", "displayName"], unitScoped: false },
  units: { delegate: "unit", search: ["name"], unitScoped: false },
};
function delegateFor(model: string) {
  const cfg = MODELS[model];
  if (!cfg) return null;
  return { cfg, d: (prisma as unknown as Record<string, { findMany: Function; create: Function; update: Function; delete: Function; count: Function }>)[cfg.delegate] };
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
function stripSecrets<T extends Record<string, unknown>>(row: T): T {
  const { passwordHash: _ph, ...rest } = row as Record<string, unknown>;
  return rest as T;
}
function clean(body: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) {
    if (v === "" || v === null || v === undefined) continue;
    if (k === "passwordHash") continue;
    out[k] = normalizeDate(v);
  }
  return out;
}
export async function GET(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  const { cfg, d } = found;
  const q = req.nextUrl.searchParams.get("q") || "";
  const kind = req.nextUrl.searchParams.get("kind") || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || "1"));
  const take = Math.min(500, Math.max(1, Number(req.nextUrl.searchParams.get("take") || "10") || 10));
  try {
    const unitId = cfg.unitScoped ? await getCurrentUnitId() : null;
    const where: Record<string, unknown> = {};
    if (unitId) where.unitId = unitId;
    if (q) where.OR = cfg.search.map((f) => ({ [f]: { contains: q, mode: "insensitive" } }));
    // Filtro exato por tipo (ex.: kind=Atestado na lista de atestados).
    if (kind && ["documents", "agreements", "financialAccounts"].includes(model)) where.kind = kind;
    const [rows, total] = await Promise.all([
      d.findMany({ where, take, skip: (page - 1) * take, orderBy: { createdAt: "desc" } }),
      d.count({ where }),
    ]);
    return NextResponse.json({ rows: rows.map((r: Record<string, unknown>) => stripSecrets(r)), total });
  } catch (e) { return apiError(e, `crud GET ${model}`); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  const { cfg, d } = found;
  const body = clean(await req.json().catch(() => ({})));
  try {
    if (cfg.unitScoped) { const unitId = await getCurrentUnitId(); if (unitId) body.unitId = unitId; }
    await prepareUserPassword(model, body);
    const row = await d.create({ data: body });
    return NextResponse.json({ row: stripSecrets(row) });
  } catch (e) { return apiError(e, `crud ${model}`); }
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  const { d } = found;
  const id = req.nextUrl.searchParams.get("id") || "";
  const body = clean(await req.json().catch(() => ({})));
  delete body.unitId; delete body.id;
  try { await prepareUserPassword(model, body); const row = await d.update({ where: { id }, data: body }); return NextResponse.json({ row: stripSecrets(row) }); }
  catch (e) { return apiError(e, `crud ${model}`); }
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ model: string }> }) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { model } = await ctx.params;
  const found = delegateFor(model);
  if (!found) return NextResponse.json({ error: "modelo inválido" }, { status: 400 });
  const id = req.nextUrl.searchParams.get("id") || "";
  try { await found.d.delete({ where: { id } }); return NextResponse.json({ ok: true }); }
  catch (e) { return apiError(e, `crud ${model}`); }
}
