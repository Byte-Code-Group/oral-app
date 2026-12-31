import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUnitId, getCurrentUser } from "@/lib/auth";

/**
 * Emissão fiscal oficial via provedor (Focus NFe).
 *
 * Serviço de clínica odontológica = NFS-e (padrão nacional, /v2/nfsen);
 * produto = NF-e modelo 55 (SEFAZ, /v2/nfe). O token do provedor vem SÓ da
 * variável de ambiente FOCUS_NFE_TOKEN e o certificado e-CNPJ A1 fica
 * cadastrado no painel do provedor — nenhum dos dois passa pelo banco nem
 * pela tela. Sem configuração completa, nada é fingido: a API devolve a
 * lista exata do que falta.
 */

// O client Prisma local pode não conhecer os modelos novos (generate roda no
// CI); cast localizado para tipar sem depender disso.
export type FiscalConfigRow = {
  id: string; unitId: string; cnpj: string | null; razaoSocial: string | null;
  inscricaoMunicipal: string | null; inscricaoEstadual: string | null;
  regime: string; municipio: string | null; codigoMunicipioIbge: string | null;
  uf: string | null; codigoServico: string; aliquotaIss: unknown;
  ambiente: string; provedor: string; certificadoValidade: Date | null;
  cfopPadrao: string; ncmPadrao: string | null; ativo: boolean;
};
export type InvoiceRow = {
  id: string; number: string; clientName: string; clientDocument: string | null;
  description: string | null; total: unknown; status: string; sourceBlock: string | null;
  unitId: string | null; chave: string | null; protocolo: string | null;
  statusFiscal: string; pdfUrl: string | null; xmlUrl: string | null;
  providerRef: string | null; erroFiscal: string | null; ambiente: string | null;
};
type Delegate<T> = {
  findUnique: (a: unknown) => Promise<T | null>;
  upsert: (a: unknown) => Promise<T>;
  update: (a: unknown) => Promise<T>;
};
export const db = prisma as unknown as {
  fiscalConfig: Delegate<FiscalConfigRow>;
  invoice: Delegate<InvoiceRow>;
};

export const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "");
export const money = (v: unknown) => Math.round(Number(v ?? 0) * 100) / 100;

export async function sessionUnit(): Promise<{ unitId: string } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Sessão expirada. Entre novamente." }, { status: 401 }) };
  const unitId = await getCurrentUnitId();
  if (!unitId) return { error: NextResponse.json({ error: "Nenhuma unidade selecionada na sessão." }, { status: 400 }) };
  return { unitId };
}

export function focusBase(ambiente: string) {
  return ambiente === "producao" ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br";
}
export const tokenPresent = () => Boolean(process.env.FOCUS_NFE_TOKEN?.trim());

export type ChecklistItem = { chave: string; rotulo: string; ok: boolean; detalhe: string };

/** O que falta para a nota ser válida, item a item (nada de "quase lá" vago). */
export function fiscalChecklist(cfg: FiscalConfigRow | null): ChecklistItem[] {
  const cert = cfg?.certificadoValidade ? new Date(cfg.certificadoValidade) : null;
  const certOk = Boolean(cert && cert.getTime() > Date.now());
  return [
    { chave: "cnpj", rotulo: "CNPJ da clínica", ok: digits(cfg?.cnpj).length === 14, detalhe: "14 dígitos, o mesmo do certificado e do cadastro no provedor." },
    { chave: "razaoSocial", rotulo: "Razão social", ok: Boolean(cfg?.razaoSocial?.trim()), detalhe: "Como consta no CNPJ." },
    { chave: "inscricaoMunicipal", rotulo: "Inscrição municipal", ok: Boolean(cfg?.inscricaoMunicipal?.trim()), detalhe: "Cadastro de prestador de serviço na prefeitura (exigida na NFS-e)." },
    { chave: "municipioIbge", rotulo: "Município + código IBGE + UF", ok: Boolean(cfg?.municipio?.trim() && digits(cfg?.codigoMunicipioIbge).length === 7 && cfg?.uf?.trim()), detalhe: "Código IBGE de 7 dígitos do município da clínica." },
    { chave: "codigoServico", rotulo: "Código de tributação do serviço", ok: digits(cfg?.codigoServico).length === 6, detalhe: "Odontologia no padrão nacional: 04.12.01. Confirme com o contador." },
    { chave: "certificado", rotulo: "Certificado e-CNPJ A1 no provedor", ok: certOk, detalhe: cert ? `Validade informada: ${cert.toLocaleDateString("pt-BR")}. O arquivo do certificado fica só no painel do provedor.` : "Contrate o e-CNPJ A1 e cadastre no painel da Focus; aqui informe só a validade." },
    { chave: "token", rotulo: "Token do provedor no servidor", ok: tokenPresent(), detalhe: "Variável de ambiente FOCUS_NFE_TOKEN no servidor (nunca nesta tela nem no banco)." },
    { chave: "ativo", rotulo: "Emissão oficial ativada", ok: Boolean(cfg?.ativo), detalhe: "Ligue depois de conferir os itens acima." },
    { chave: "ambiente", rotulo: "Ambiente", ok: true, detalhe: cfg?.ambiente === "producao" ? "Produção: nota com valor fiscal." : "Homologação: nota de teste, sem valor fiscal. Vire para produção só após testar." },
  ];
}

/** Faltas que impedem emitir ESTA nota (serviço x produto têm exigências próprias). */
export function missingForIssue(cfg: FiscalConfigRow | null, inv: InvoiceRow, tipo: "servico" | "produto"): string[] {
  const falta: string[] = [];
  if (!cfg) return ["Configuração Fiscal da unidade (preencha em NF-e > Configuração Fiscal)"];
  if (!tokenPresent()) falta.push("token do provedor no servidor (variável FOCUS_NFE_TOKEN)");
  if (!cfg.ativo) falta.push("ativar a emissão oficial na Configuração Fiscal");
  if (digits(cfg.cnpj).length !== 14) falta.push("CNPJ da clínica (14 dígitos)");
  if (!cfg.razaoSocial?.trim()) falta.push("razão social");
  if (tipo === "servico") {
    if (!cfg.inscricaoMunicipal?.trim()) falta.push("inscrição municipal");
    if (digits(cfg.codigoMunicipioIbge).length !== 7) falta.push("código IBGE do município (7 dígitos)");
    if (digits(cfg.codigoServico).length !== 6) falta.push("código de tributação do serviço (ex.: 04.12.01)");
  } else {
    if (!cfg.inscricaoEstadual?.trim()) falta.push("inscrição estadual (NF-e de produto)");
    if (!cfg.uf?.trim()) falta.push("UF da clínica");
    if (digits(cfg.ncmPadrao).length !== 8) falta.push("NCM padrão do produto (8 dígitos, confirme com o contador)");
  }
  if (!inv.description?.trim()) falta.push("descrição do serviço/produto na nota");
  if (money(inv.total) <= 0) falta.push("valor total da nota maior que zero");
  const doc = digits(inv.clientDocument);
  if (doc.length !== 11 && doc.length !== 14) falta.push("CPF/CNPJ do cliente na nota");
  if (inv.status === "Cancelada") falta.push("nota interna cancelada não pode ser emitida");
  return falta;
}

export const tipoDaNota = (inv: InvoiceRow): "servico" | "produto" =>
  inv.sourceBlock === "nf-produto" ? "produto" : "servico";
export const endpointDaNota = (tipo: "servico" | "produto") => (tipo === "produto" ? "nfe" : "nfsen");

async function focusFetch(cfg: FiscalConfigRow, path: string, init?: RequestInit) {
  const token = process.env.FOCUS_NFE_TOKEN!.trim();
  const res = await fetch(`${focusBase(cfg.ambiente)}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${token}:`).toString("base64")}`,
      ...(init?.headers ?? {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, ok: res.ok, body };
}

/** Mensagem de erro do provedor, verbatim quando houver (sem inventar). */
export function providerError(body: Record<string, unknown>, httpStatus: number): string {
  const erros = body.erros as Array<{ codigo?: string; mensagem?: string }> | undefined;
  if (Array.isArray(erros) && erros.length) {
    return erros.map((e) => [e.codigo, e.mensagem].filter(Boolean).join(" — ")).join("; ");
  }
  const msg = [body.mensagem_sefaz, body.mensagem, body.erro, body.message].find((v) => typeof v === "string" && v);
  return msg ? String(msg) : `Provedor respondeu HTTP ${httpStatus} sem detalhe.`;
}

const absUrl = (cfg: FiscalConfigRow, v: unknown): string | null => {
  if (typeof v !== "string" || !v) return null;
  return v.startsWith("http") ? v : `${focusBase(cfg.ambiente)}${v.startsWith("/") ? "" : "/"}${v}`;
};

/** Traduz a resposta da Focus para os campos fiscais da nota. */
export function mapProviderResult(cfg: FiscalConfigRow, body: Record<string, unknown>) {
  const raw = String(body.status ?? "").toLowerCase();
  const statusFiscal = /autorizad/.test(raw) ? "Autorizada"
    : /cancelad/.test(raw) ? "Cancelada"
    : /processando|pendente|enviad/.test(raw) ? "Processando"
    : /denegad|rejeitad|erro/.test(raw) ? "Rejeitada"
    : raw ? "Processando" : "Processando";
  const chave = [body.chave_nfe, body.chave_nfse, body.chave, body.codigo_verificacao].find((v) => typeof v === "string" && v);
  const protocolo = [body.numero_protocolo, body.protocolo, body.numero].find((v) => v !== undefined && v !== null && v !== "");
  return {
    statusFiscal,
    chave: chave ? String(chave) : null,
    protocolo: protocolo !== undefined ? String(protocolo) : null,
    pdfUrl: absUrl(cfg, body.caminho_danfe ?? body.caminho_pdf ?? body.url_pdf ?? body.pdf_url),
    xmlUrl: absUrl(cfg, body.caminho_xml_nota_fiscal ?? body.caminho_xml ?? body.url_xml ?? body.xml_url),
    erroFiscal: statusFiscal === "Rejeitada" ? providerError(body, 422) : null,
    ambiente: cfg.ambiente,
  };
}

export async function loadInvoiceForUnit(invoiceId: string, unitId: string) {
  const inv = await db.invoice.findUnique({ where: { id: invoiceId } });
  if (!inv) return { error: NextResponse.json({ error: "Nota não encontrada." }, { status: 404 }) };
  if (inv.unitId && inv.unitId !== unitId) {
    return { error: NextResponse.json({ error: "Esta nota pertence a outra unidade." }, { status: 403 }) };
  }
  const cfg = await db.fiscalConfig.findUnique({ where: { unitId } });
  return { inv, cfg };
}

export { focusFetch };
