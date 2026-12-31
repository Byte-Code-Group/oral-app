import { NextResponse } from "next/server";
import {
  db, endpointDaNota, focusFetch, loadInvoiceForUnit, mapProviderResult,
  providerError, sessionUnit, tipoDaNota, tokenPresent,
} from "../_lib";

export async function POST(req: Request) {
  const s = await sessionUnit();
  if ("error" in s) return s.error;
  const b = (await req.json().catch(() => ({}))) as { invoiceId?: string; justificativa?: string };
  if (!b.invoiceId) return NextResponse.json({ error: "Informe a nota (invoiceId)." }, { status: 422 });
  const justificativa = (b.justificativa ?? "").trim();
  if (justificativa.length < 15) {
    return NextResponse.json(
      { error: "A justificativa do cancelamento precisa ter pelo menos 15 caracteres." },
      { status: 422 },
    );
  }
  const loaded = await loadInvoiceForUnit(b.invoiceId, s.unitId);
  if ("error" in loaded) return loaded.error;
  const { inv, cfg } = loaded;
  if (!inv.providerRef || inv.statusFiscal === "NaoEmitida") {
    return NextResponse.json(
      { error: "Esta nota não tem emissão oficial para cancelar (é só registro interno)." },
      { status: 422 },
    );
  }
  if (inv.statusFiscal === "Cancelada") {
    return NextResponse.json({ error: "Esta nota já está cancelada no provedor." }, { status: 409 });
  }
  if (!cfg || !tokenPresent()) {
    return NextResponse.json(
      { error: "Falta configuração fiscal ou o token do provedor no servidor (FOCUS_NFE_TOKEN)." },
      { status: 422 },
    );
  }
  let result;
  try {
    result = await focusFetch(cfg, `/v2/${endpointDaNota(tipoDaNota(inv))}/${encodeURIComponent(inv.providerRef)}`, {
      method: "DELETE",
      body: JSON.stringify({ justificativa }),
    });
  } catch {
    return NextResponse.json({ error: "Não foi possível falar com o provedor fiscal." }, { status: 502 });
  }
  if (result.status >= 400) {
    const erro = providerError(result.body, result.status);
    await db.invoice.update({ where: { id: inv.id }, data: { erroFiscal: `Cancelamento recusado: ${erro}` } });
    return NextResponse.json({ error: `O provedor recusou o cancelamento: ${erro}` }, { status: 422 });
  }
  const mapped = mapProviderResult(cfg, result.body);
  const updated = await db.invoice.update({
    where: { id: inv.id },
    data: { ...mapped, statusFiscal: mapped.statusFiscal === "Processando" ? "Cancelada" : mapped.statusFiscal, status: "Cancelada" },
  });
  return NextResponse.json({ ok: true, statusFiscal: updated.statusFiscal, mensagem: "Nota oficial cancelada no provedor." });
}
