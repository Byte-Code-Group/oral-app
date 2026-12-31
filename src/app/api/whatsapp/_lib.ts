import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUnitId, getCurrentUser } from "@/lib/auth";

/**
 * WhatsApp oficial (Cloud API da Meta). O token vem SÓ da variável de
 * ambiente WHATSAPP_TOKEN; a configuração da unidade guarda apenas ids
 * públicos (phoneNumberId, WABA, template). Conversa iniciada pela clínica
 * exige template aprovado na Meta e opt-in do paciente.
 */

// Custo por mensagem entregue no Brasil (referência dez/2026, conferir na Meta).
export const CUSTO_POR_MENSAGEM: Record<string, number> = {
  marketing: 0.3217,
  utilidade: 0.035,
};

export type WhatsAppConfigRow = {
  id: string; unitId: string; phoneNumberId: string | null; wabaId: string | null;
  displayNumber: string | null; templatePadrao: string | null;
  templateIdioma: string; categoria: string;
};
export type DispatchRow = {
  id: string; campaignId: string | null; recipientName: string; phone: string | null;
  message: string; status: string; unitId: string | null;
  providerMessageId: string | null; erroEnvio: string | null;
};
type Delegate<T> = {
  findUnique: (a: unknown) => Promise<T | null>;
  findMany: (a: unknown) => Promise<T[]>;
  upsert: (a: unknown) => Promise<T>;
  update: (a: unknown) => Promise<T>;
  updateMany: (a: unknown) => Promise<{ count: number }>;
};
export const db = prisma as unknown as {
  whatsAppConfig: Delegate<WhatsAppConfigRow>;
  messageDispatch: Delegate<DispatchRow>;
};

export const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "");
export const tokenPresent = () => Boolean(process.env.WHATSAPP_TOKEN?.trim());
export const graphVersion = () => process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v23.0";

export async function sessionUnit(): Promise<{ unitId: string } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Sessão expirada. Entre novamente." }, { status: 401 }) };
  const unitId = await getCurrentUnitId();
  if (!unitId) return { error: NextResponse.json({ error: "Nenhuma unidade selecionada na sessão." }, { status: 400 }) };
  return { unitId };
}

export type ChecklistItem = { chave: string; rotulo: string; ok: boolean; detalhe: string };

export function whatsappChecklist(cfg: WhatsAppConfigRow | null): ChecklistItem[] {
  return [
    { chave: "numero", rotulo: "Número dedicado registrado na Cloud API", ok: Boolean(cfg?.phoneNumberId?.trim()), detalhe: "Chip/número só da clínica, sem WhatsApp comum ativo. Informe o Phone Number ID do painel da Meta (pode ser o mesmo número/WABA do ByteCrew)." },
    { chave: "waba", rotulo: "Conta do WhatsApp Business (WABA)", ok: Boolean(cfg?.wabaId?.trim()), detalhe: "ID da conta no Gerenciador do WhatsApp da Meta." },
    { chave: "template", rotulo: "Template aprovado na Meta", ok: Boolean(cfg?.templatePadrao?.trim()), detalhe: "Nome exato do template aprovado, com parâmetro {{1}} para o primeiro nome. Sem template aprovado a Meta não deixa iniciar conversa." },
    { chave: "token", rotulo: "Token no servidor", ok: tokenPresent(), detalhe: "Variável de ambiente WHATSAPP_TOKEN no servidor (token de usuário do sistema, nunca nesta tela nem no banco)." },
    { chave: "empresa", rotulo: "Empresa verificada + pagamento na Meta", ok: false, detalhe: "Confira no painel da Meta: portfólio verificado e forma de pagamento ativa. Sem isso o envio é bloqueado/limitado. (Item manual — o sistema não lê o painel.)" },
    { chave: "optin", rotulo: "Opt-in dos pacientes", ok: false, detalhe: "Só envie para quem autorizou receber mensagens; campanha sem opt-in derruba a qualidade do número. (Item manual.)" },
  ];
}

/** Faltas que impedem o envio oficial (itens manuais do checklist não bloqueiam aqui). */
export function missingForSend(cfg: WhatsAppConfigRow | null): string[] {
  const falta: string[] = [];
  if (!cfg?.phoneNumberId?.trim()) falta.push("Phone Number ID do número registrado (Configuração do WhatsApp na campanha)");
  if (!cfg?.templatePadrao?.trim()) falta.push("nome do template aprovado na Meta");
  if (!tokenPresent()) falta.push("token no servidor (variável WHATSAPP_TOKEN)");
  return falta;
}
