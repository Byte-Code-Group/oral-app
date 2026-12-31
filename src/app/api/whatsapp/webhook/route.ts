import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "../_lib";

/**
 * Webhook da Cloud API: a Meta chama aqui para confirmar a assinatura
 * (GET, hub.challenge) e para avisar entregue/lido/falhou (POST).
 * Configure no painel da Meta a URL pública /api/whatsapp/webhook e o mesmo
 * valor de WHATSAPP_VERIFY_TOKEN do servidor. Se WHATSAPP_APP_SECRET estiver
 * definido, a assinatura x-hub-signature-256 é conferida.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return NextResponse.json({ error: "Verificação recusada." }, { status: 403 });
}

const STATUS_MAP: Record<string, string> = {
  sent: "Enviado",
  delivered: "Entregue",
  read: "Lido",
  failed: "Erro",
};

export async function POST(req: Request) {
  const raw = await req.text();
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (appSecret) {
    const sig = req.headers.get("x-hub-signature-256") ?? "";
    const expected = `sha256=${createHmac("sha256", appSecret).update(raw).digest("hex")}`;
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Assinatura inválida." }, { status: 403 });
    }
  }
  type StatusEvent = { id?: string; status?: string; errors?: Array<{ title?: string; message?: string }> };
  let payload: { entry?: Array<{ changes?: Array<{ value?: { statuses?: StatusEvent[] } }> }> } = {};
  try { payload = JSON.parse(raw); } catch { /* corpo inválido: responde 200 para a Meta não reenviar */ }

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const st of change.value?.statuses ?? []) {
        if (!st.id || !st.status || !STATUS_MAP[st.status]) continue;
        const erro = st.errors?.map((e) => e.title || e.message).filter(Boolean).join("; ");
        await db.messageDispatch.updateMany({
          where: { providerMessageId: st.id },
          data: { status: STATUS_MAP[st.status], ...(erro ? { erroEnvio: erro } : {}) },
        });
      }
    }
  }
  return NextResponse.json({ ok: true });
}
