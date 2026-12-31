import { NextResponse } from "next/server";
import { db, digits, fiscalChecklist, sessionUnit, tokenPresent, type FiscalConfigRow } from "../_lib";

const serialize = (cfg: FiscalConfigRow | null) => ({
  config: cfg ? {
    ...cfg,
    aliquotaIss: cfg.aliquotaIss === null ? null : Number(cfg.aliquotaIss),
    certificadoValidade: cfg.certificadoValidade ? new Date(cfg.certificadoValidade).toISOString().slice(0, 10) : null,
  } : null,
  checklist: fiscalChecklist(cfg),
  // Só sim/não: o valor do token nunca sai do servidor.
  tokenPresente: tokenPresent(),
  prontoParaEmitir: fiscalChecklist(cfg).filter((i) => i.chave !== "ambiente").every((i) => i.ok),
});

export async function GET() {
  const s = await sessionUnit();
  if ("error" in s) return s.error;
  const cfg = await db.fiscalConfig.findUnique({ where: { unitId: s.unitId } });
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
  const cnpj = digits(b.cnpj);
  if (cnpj && cnpj.length !== 14) {
    return NextResponse.json({ error: "CNPJ precisa ter 14 dígitos." }, { status: 422 });
  }
  const ibge = digits(b.codigoMunicipioIbge);
  if (ibge && ibge.length !== 7) {
    return NextResponse.json({ error: "Código IBGE do município precisa ter 7 dígitos." }, { status: 422 });
  }
  const ambiente = b.ambiente === "producao" ? "producao" : "homologacao";
  const data = {
    cnpj: cnpj || null,
    razaoSocial: text("razaoSocial"),
    inscricaoMunicipal: text("inscricaoMunicipal"),
    inscricaoEstadual: text("inscricaoEstadual"),
    regime: text("regime") ?? "simples_nacional",
    municipio: text("municipio"),
    codigoMunicipioIbge: ibge || null,
    uf: text("uf")?.toUpperCase().slice(0, 2) ?? null,
    codigoServico: text("codigoServico") ?? "04.12.01",
    aliquotaIss: b.aliquotaIss === null || b.aliquotaIss === "" || b.aliquotaIss === undefined
      ? null : Number(b.aliquotaIss),
    ambiente,
    provedor: "focus",
    certificadoValidade: text("certificadoValidade") ? new Date(`${text("certificadoValidade")}T12:00:00`) : null,
    cfopPadrao: digits(b.cfopPadrao) || "5102",
    ncmPadrao: digits(b.ncmPadrao) || null,
    ativo: b.ativo === true,
  };
  if (data.aliquotaIss !== null && (Number.isNaN(data.aliquotaIss) || data.aliquotaIss < 0 || data.aliquotaIss > 100)) {
    return NextResponse.json({ error: "Alíquota de ISS inválida (informe em %, ex.: 2 ou 5)." }, { status: 422 });
  }
  const cfg = await db.fiscalConfig.upsert({
    where: { unitId: s.unitId },
    create: { unitId: s.unitId, ...data },
    update: data,
  });
  return NextResponse.json(serialize(cfg));
}
