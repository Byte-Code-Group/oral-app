import { NextResponse } from "next/server";
import {
  CUSTO_POR_MENSAGEM, db, missingForSend, sessionUnit, tokenPresent,
  whatsappChecklist, type WhatsAppConfigRow,
} from "../_lib";

const serialize = (cfg: WhatsAppConfigRow | null) => ({
  config: cfg,
  checklist: whatsappChecklist(cfg),
  tokenPresente: tokenPresent(),
  configurado: missingForSend(cfg).length === 0,
  faltando: missingForSend(cfg),
  custos: CUSTO_POR_MENSAGEM,
});

export async function GET() {
  const s = await sessionUnit();
  if ("error" in s) return s.error;
  const cfg = await db.whatsAppConfig.findUnique({ where: { unitId: s.unitId } });
  return NextResponse.json(serialize(cfg));
}

export async function PUT(req: Request) {
  const s = await sessionUnit();
  if ("error" in s) return s.error;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const text = (k: string) => {
    const v = typeof b[k] === "string" ? (b[k] as string).trim() : "";
    return v || null;
  };
  const data = {
    phoneNumberId: text("phoneNumberId"),
    wabaId: text("wabaId"),
    displayNumber: text("displayNumber"),
    templatePadrao: text("templatePadrao"),
    templateIdioma: text("templateIdioma") ?? "pt_BR",
    categoria: b.categoria === "utilidade" ? "utilidade" : "marketing",
  };
  const cfg = await db.whatsAppConfig.upsert({
    where: { unitId: s.unitId },
    create: { unitId: s.unitId, ...data },
    update: data,
  });
  return NextResponse.json(serialize(cfg));
}
