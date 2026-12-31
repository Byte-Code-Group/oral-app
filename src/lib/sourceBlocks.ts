/**
 * Separação dos blocos que compartilham a mesma tabela.
 *
 * O valor gravado em `sourceBlock` é um identificador estável do bloco
 * (não o título exibido), para renomear a tela não órfão os registros.
 * Registros antigos, criados antes da separação, têm `sourceBlock` nulo e
 * continuam visíveis no bloco principal de cada tabela.
 */
export const SOURCE_BLOCKS = {
  installments: {
    principal: "cobrancas",
    blocks: [
      "conta-corrente-credito-cliente",
      "conta-corrente-cliente",
      "conta-corrente-prestador",
      "cobrancas-recorrencia",
      "cobrancas",
      "mensalidade-contrato-oralvidas",
      "cobrancas-dentalvidas",
      "cobrancas-dentalvidas-nao-cobrados",
    ],
  },
  financialTransactions: {
    principal: "vendas-pag-todos",
    blocks: [
      "pagamento-premiacao",
      "vendas-pag-todos",
      "cartao-fidelidade",
      "recebimento-mensalidade-dentalvidas",
      "painel-comissoes",
    ],
  },
  priceTables: {
    principal: "grupo-taxas-procedimentos-genericos",
    blocks: [
      "aliquota-impostos-retencao-nf",
      "tabela-proteticos",
      "grupo-taxas-procedimentos-genericos",
      "grupo-taxas-estoque",
      "planos-nf-disponiveis",
    ],
  },
  documentTemplates: {
    principal: "anamnese",
    blocks: ["anamnese", "restricoes-terapeuticas", "doencas", "assinaturas-configuracoes"],
  },
  agreements: {
    principal: "convenios-planos",
    blocks: [
      "convenios-planos",
      "cadastro-bloqueios-dentalvidas",
      "contrato-oralvidas",
      "venda-contrato-oralvidas",
      "mensalidades-dentalvidas",
      "tratamentos-dentalvidas",
      "tratamentos-orto-dentalvidas",
      "relatorio-recebimentos-dentalvidas",
      "relatorio-pagamentos-dentalvidas",
      "relatorio-geral-dentalvidas",
      "relatorio-recebimento-mensalidades-dentalvidas-clinica",
      "prospeccao-dentalvidas",
      "relatorio-limpeza-bonificada-dentalvidas",
      "indicadores-plano-dentalvidas",
    ],
  },
  digitalSignatures: {
    principal: "gestao-documentos",
    blocks: ["gestao-documentos", "assinatura-responsavel-unidade", "assinatura-responsavel-tecnico"],
  },
  evaluations: {
    principal: "questionarios",
    blocks: ["questionarios", "triagem"],
  },
  packages: {
    principal: "combos-intervencoes",
    blocks: ["combos-intervencoes", "clubes"],
  },
  messageTemplates: {
    principal: "modelos-de-mensagem",
    blocks: ["modelos-de-mensagem", "contextos"],
  },
  procedures: {
    principal: "procedimentos-genericos",
    blocks: [
      "gastos-proteticos",
      "simbolos-graficos",
      "procedimentos-genericos",
      "simbolos-diagrama",
      "tabela-intervencoes",
      "tabela-radiologias",
      "componentes-implante",
      "tabela-implantes",
    ],
  },
  invoices: {
    principal: "nf-servico-matriz",
    blocks: ["nf-servico-matriz", "nf-produto", "nf-servico-avulsa"],
  },
  stockMovements: {
    principal: "ajustes-programados",
    blocks: ["ajustes-programados", "entrada-xml"],
  },
} as const;

export type ScopedModel = keyof typeof SOURCE_BLOCKS;

export function isScopedModel(model: string): model is ScopedModel {
  return model in SOURCE_BLOCKS;
}

export function isValidSourceBlock(model: string, scope: unknown): scope is string {
  return (
    isScopedModel(model) &&
    typeof scope === "string" &&
    (SOURCE_BLOCKS[model].blocks as readonly string[]).includes(scope)
  );
}
