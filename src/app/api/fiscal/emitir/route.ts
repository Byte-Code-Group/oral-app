import { NextResponse } from "next/server";
import {
  db, digits, endpointDaNota, focusFetch, loadInvoiceForUnit, mapProviderResult,
  missingForIssue, money, providerError, sessionUnit, tipoDaNota,
  type FiscalConfigRow, type InvoiceRow,
} from "../_lib";

/** Payload NFS-e padrão nacional (serviço odontológico) para a Focus. */
function payloadServico(cfg: FiscalConfigRow, inv: InvoiceRow) {
  const doc = digits(inv.clientDocument);
  const codigo = digits(cfg.codigoServico); // 041201
  return {
    data_emissao: new Date().toISOString(),
    natureza_operacao: 1, // tributação no município
    optante_simples_nacional: cfg.regime.startsWith("simples") || cfg.regime === "mei" ? 1 : 2,
    incentivador_cultural: 2,
    prestador: {
      cnpj: digits(cfg.cnpj),
      inscricao_municipal: cfg.inscricaoMunicipal,
      codigo_municipio: digits(cfg.codigoMunicipioIbge),
    },
    tomador: {
      ...(doc.length === 14 ? { cnpj: doc } : { cpf: doc }),
      razao_social: inv.clientName,
    },
    servico: {
      aliquota: cfg.aliquotaIss === null ? undefined : Number(cfg.aliquotaIss),
      discriminacao: inv.description,
      iss_retido: false,
      item_lista_servico: `${codigo.slice(0, 2)}.${codigo.slice(2, 4)}`, // 04.12
      codigo_tributacao_nacional: codigo, // cTribNac 041201
      codigo_municipio: digits(cfg.codigoMunicipioIbge),
      valor_servicos: money(inv.total),
    },
  };
}

/** Payload NF-e modelo 55 (produto) para a Focus. */
function payloadProduto(cfg: FiscalConfigRow, inv: InvoiceRow) {
  const doc = digits(inv.clientDocument);
  const total = money(inv.total);
  const simples = cfg.regime.startsWith("simples") || cfg.regime === "mei";
  return {
    natureza_operacao: "Venda de mercadoria",
    data_emissao: new Date().toISOString(),
    tipo_documento: 1,
    finalidade_emissao: 1,
    consumidor_final: 1,
    presenca_comprador: 1,
    modalidade_frete: 9, // sem frete
    cnpj_emitente: digits(cfg.cnpj),
    nome_emitente: cfg.razaoSocial,
    inscricao_estadual_emitente: cfg.inscricaoEstadual,
    uf_emitente: cfg.uf,
    nome_destinatario: inv.clientName,
    ...(doc.length === 14 ? { cnpj_destinatario: doc } : { cpf_destinatario: doc }),
    valor_produtos: total,
    valor_total: total,
    items: [{
      numero_item: 1,
      codigo_produto: inv.number,
      descricao: inv.description,
      cfop: digits(cfg.cfopPadrao) || "5102",
      codigo_ncm: digits(cfg.ncmPadrao),
      unidade_comercial: "UN",
      quantidade_comercial: 1,
      valor_unitario_comercial: total,
      valor_bruto: total,
      icms_origem: 0,
      icms_situacao_tributaria: simples ? "102" : "00",
      pis_situacao_tributaria: "07",
      cofins_situacao_tributaria: "07",
    }],
    formas_pagamento: [{ forma_pagamento: "99", valor_pagamento: total }],
  };
}

export async function POST(req: Request) {
  const s = await sessionUnit();
  if ("error" in s) return s.error;
  const b = (await req.json().catch(() => ({}))) as { invoiceId?: string };
  if (!b.invoiceId) return NextResponse.json({ error: "Informe a nota (invoiceId)." }, { status: 422 });
  const loaded = await loadInvoiceForUnit(b.invoiceId, s.unitId);
  if ("error" in loaded) return loaded.error;
  const { inv, cfg } = loaded;
  const tipo = tipoDaNota(inv);

  if (inv.statusFiscal === "Autorizada" && inv.chave) {
    return NextResponse.json(
      { error: `Esta nota já está autorizada (chave ${inv.chave}). Não emita de novo.` },
      { status: 409 },
    );
  }
  const faltando = missingForIssue(cfg, inv, tipo);
  if (faltando.length || !cfg) {
    return NextResponse.json(
      { error: `Ainda não dá para emitir a nota oficial. Falta: ${faltando.join("; ")}.`, faltando },
      { status: 422 },
    );
  }

  // Referência única no provedor: reenviar a mesma não duplica a nota.
  // Após rejeição, nova referência para permitir corrigir e reemitir.
  const ref = inv.providerRef && inv.statusFiscal !== "Rejeitada"
    ? inv.providerRef
    : `oral-${inv.id}${inv.statusFiscal === "Rejeitada" ? `-${Date.now().toString(36)}` : ""}`;
  const payload = tipo === "produto" ? payloadProduto(cfg, inv) : payloadServico(cfg, inv);

  let result;
  try {
    result = await focusFetch(cfg, `/v2/${endpointDaNota(tipo)}?ref=${encodeURIComponent(ref)}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível falar com o provedor fiscal. Nada foi emitido; tente novamente." },
      { status: 502 },
    );
  }

  if (result.status >= 400) {
    const erro = providerError(result.body, result.status);
    await db.invoice.update({
      where: { id: inv.id },
      data: { providerRef: ref, statusFiscal: "Rejeitada", erroFiscal: erro, ambiente: cfg.ambiente },
    });
    return NextResponse.json(
      { error: `O provedor recusou a emissão: ${erro}`, statusFiscal: "Rejeitada" },
      { status: 422 },
    );
  }

  const mapped = mapProviderResult(cfg, result.body);
  const updated = await db.invoice.update({
    where: { id: inv.id },
    data: { providerRef: ref, ...mapped },
  });
  return NextResponse.json({
    ok: true,
    tipo,
    ambiente: cfg.ambiente,
    statusFiscal: updated.statusFiscal,
    chave: updated.chave,
    protocolo: updated.protocolo,
    pdfUrl: updated.pdfUrl,
    xmlUrl: updated.xmlUrl,
    mensagem: updated.statusFiscal === "Autorizada"
      ? cfg.ambiente === "producao"
        ? "Nota autorizada — válida, com chave/protocolo."
        : "Nota autorizada em HOMOLOGAÇÃO (teste, sem valor fiscal)."
      : "Nota enviada ao provedor e em processamento. Use Consultar para atualizar o status.",
  });
}
