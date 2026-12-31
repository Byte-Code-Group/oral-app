import { NextResponse } from "next/server";
import {
  db, endpointDaNota, focusFetch, loadInvoiceForUnit, mapProviderResult,
  providerError, sessionUnit, tipoDaNota, tokenPresent,
} from "../_lib";

export async function GET(req: Request) {
  const s = await sessionUnit();
  if ("error" in s) return s.error;
  const invoiceId = new URL(req.url).searchParams.get("invoiceId");
  if (!invoiceId) return NextResponse.json({ error: "Informe a nota (invoiceId)." }, { status: 422 });
  const loaded = await loadInvoiceForUnit(invoiceId, s.unitId);
  if ("error" in loaded) return loaded.error;
  const { inv, cfg } = loaded;
  if (!inv.providerRef) {
    return NextResponse.json(
      { error: "Esta nota ainda não foi enviada ao provedor. Use Emitir oficial primeiro." },
      { status: 422 },
    );
  }
  if (!cfg || !tokenPresent()) {
    return NextResponse.json(
      { error: "Falta configuração fiscal ou o token do provedor no servidor (FOCUS_NFE_TOKEN)." },
      { status: 422 },
    );
  }
  let result;
  try {
    result = await focusFetch(cfg, `/v2/${endpointDaNota(tipoDaNota(inv))}/${encodeURIComponent(inv.providerRef)}`);
  } catch {
    return NextResponse.json({ error: "Não foi possível falar com o provedor fiscal." }, { status: 502 });
  }
  if (result.status >= 400) {
    return NextResponse.json(
      { error: `Consulta recusada pelo provedor: ${providerError(result.body, result.status)}` },
      { status: 422 },
    );
  }
  const mapped = mapProviderResult(cfg, result.body);
  const updated = await db.invoice.update({ where: { id: inv.id }, data: mapped });
  return NextResponse.json({
    ok: true,
    statusFiscal: updated.statusFiscal,
    chave: updated.chave,
    protocolo: updated.protocolo,
    pdfUrl: updated.pdfUrl,
    xmlUrl: updated.xmlUrl,
    erroFiscal: updated.erroFiscal,
    ambiente: updated.ambiente,
  });
}
