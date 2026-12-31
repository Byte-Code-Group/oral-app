import { NextResponse } from "next/server";
import { CUSTO_POR_MENSAGEM, db, digits, graphVersion, missingForSend, sessionUnit } from "../_lib";

const JA_ENVIADO = ["Enviado", "Entregue", "Lido"];

/**
 * Envia disparos pelo WhatsApp oficial (template aprovado, parâmetro {{1}}
 * = primeiro nome). Sem configuração completa devolve o que falta — o
 * fallback manual continua sendo o link wa.me na tela.
 */
export async function POST(req: Request) {
  const s = await sessionUnit();
  if ("error" in s) return s.error;
  const b = (await req.json().catch(() => ({}))) as { dispatchIds?: string[]; campaignId?: string };
  if (!b.campaignId && !(Array.isArray(b.dispatchIds) && b.dispatchIds.length)) {
    return NextResponse.json({ error: "Informe campaignId ou dispatchIds." }, { status: 422 });
  }
  const cfg = await db.whatsAppConfig.findUnique({ where: { unitId: s.unitId } });
  const faltando = missingForSend(cfg);
  if (faltando.length || !cfg) {
    return NextResponse.json(
      { error: `WhatsApp oficial ainda não configurado. Falta: ${faltando.join("; ")}.`, faltando },
      { status: 422 },
    );
  }

  const dispatches = await db.messageDispatch.findMany({
    where: {
      ...(b.campaignId ? { campaignId: b.campaignId } : { id: { in: b.dispatchIds } }),
      OR: [{ unitId: s.unitId }, { unitId: null }],
    },
    orderBy: { createdAt: "asc" },
    take: 500,
  });
  if (!dispatches.length) {
    return NextResponse.json({ error: "Nenhum disparo encontrado para enviar." }, { status: 404 });
  }

  const token = process.env.WHATSAPP_TOKEN!.trim();
  const url = `https://graph.facebook.com/${graphVersion()}/${cfg.phoneNumberId}/messages`;
  let enviados = 0, erros = 0, ignorados = 0;
  const detalhesErro: string[] = [];

  for (const d of dispatches) {
    if (JA_ENVIADO.includes(d.status)) { ignorados++; continue; }
    let to = digits(d.phone);
    if (to.length === 10 || to.length === 11) to = `55${to}`;
    if (to.length < 12) {
      erros++;
      await db.messageDispatch.update({
        where: { id: d.id },
        data: { status: "Erro", erroEnvio: "Telefone inválido ou sem DDI/DDD." },
      });
      continue;
    }
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "template",
          template: {
            name: cfg.templatePadrao,
            language: { code: cfg.templateIdioma || "pt_BR" },
            components: [{
              type: "body",
              parameters: [{ type: "text", text: d.recipientName.split(" ")[0] || d.recipientName }],
            }],
          },
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string; error_data?: { details?: string } };
      };
      if (!res.ok || !body.messages?.[0]?.id) {
        const erro = body.error?.error_data?.details || body.error?.message || `Meta respondeu HTTP ${res.status}.`;
        erros++;
        if (detalhesErro.length < 3) detalhesErro.push(`${d.recipientName}: ${erro}`);
        await db.messageDispatch.update({
          where: { id: d.id },
          data: { status: "Erro", erroEnvio: erro },
        });
        continue;
      }
      enviados++;
      await db.messageDispatch.update({
        where: { id: d.id },
        data: { status: "Enviado", providerMessageId: body.messages[0].id, erroEnvio: null },
      });
    } catch {
      erros++;
      await db.messageDispatch.update({
        where: { id: d.id },
        data: { status: "Erro", erroEnvio: "Falha de conexão com a Meta. Tente novamente." },
      });
    }
  }

  const custoUnitario = CUSTO_POR_MENSAGEM[cfg.categoria] ?? CUSTO_POR_MENSAGEM.marketing;
  return NextResponse.json({
    ok: true,
    enviados, erros, ignorados,
    categoria: cfg.categoria,
    custoEstimado: Math.round(enviados * custoUnitario * 10000) / 10000,
    mensagem: `${enviados} enviada(s) pelo WhatsApp oficial${erros ? `, ${erros} com erro` : ""}${ignorados ? `, ${ignorados} já enviada(s) ignorada(s)` : ""}.`,
    detalhesErro,
  });
}
