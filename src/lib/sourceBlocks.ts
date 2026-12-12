/**
 * Separação dos blocos do Financeiro que compartilham a mesma tabela.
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
