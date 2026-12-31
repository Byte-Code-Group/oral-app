/** Listas de opções definidas do sistema: campo que só aceita um destes
 *  valores é seletor (combobox com busca), nunca texto livre — senão o
 *  mesmo status nasce escrito de três jeitos e relatório/filtro quebra. */

/** Origens de lead da Captação (mesma lista no CRM). */
export const LEAD_ORIGENS = ["3S", "Facebook", "Google", "Indicação (Cap. Interna)", "Instagram", "Panfletagem", "Parceria (Urna)", "Projeto empresa (Convênio)", "Projeto Escola", "Site", "W3V"];
/** Tratamentos de interesse do lead (Captação/CRM). */
export const LEAD_TRATAMENTOS = ["Clínica Geral", "Implantodontia", "Ortodontia", "Prótese"];

/** Status de agendamento (agenda e Configurações > Agenda). */
export const APPOINTMENT_STATUSES = ["Agendado", "Confirmado", "Sala de Espera", "Em Atendimento", "Atendido", "Atendido/Não Confirmado", "Falta", "Remarcado", "Retorno", "Avaliação", "Manutenção Ortodôntica", "Bloqueio"];

/**
 * Opções fixas por modelo.campo dos blocos CRUD (CrudTable). Valor antigo
 * fora da lista continua aparecendo ao editar, para nada sumir da tela.
 */
export type SelectOption = string | { value: string; label: string };
export const SELECT_OPTIONS: Record<string, SelectOption[]> = {
  "financialAccounts.kind": ["Conta", "Conta Bancária", "Cartão de Crédito", "Caixa"],
  "financialTransactions.kind": ["Receita", "Despesa"],
  "financialTransactions.status": ["Pendente", "Pago", "Vencido", "Cancelado"],
  "installments.kind": ["Receber", "Pagar"],
  "installments.status": ["Pendente", "Pago", "Vencido", "Cancelado"],
  "agreements.kind": [{ value: "O", label: "O — Operadora" }, { value: "C", label: "C — Convênio/empresa" }, { value: "P", label: "P — Particular" }],
  "agreements.status": ["Ativo", "Inativo"],
  "leads.origin": LEAD_ORIGENS,
  "leads.interest": LEAD_TRATAMENTOS,
  "leads.status": ["Novo", "Em atendimento", "Agendado", "Convertido", "Perdido"],
  "documents.status": ["Ativo", "Arquivado"],
  "documents.kind": ["Atestado", "Receita", "Contrato", "Anexo", "Outro"],
  "documentTemplates.kind": ["Atestado", "Receita", "Contrato", "Anexo", "Outro"],
  "digitalSignatures.status": ["Pendente", "Assinado", "Cancelado"],
  "invoices.status": ["Emitida", "Pendente", "Cancelado"],
  "smsCampaigns.status": ["Ativa", "Pausada", "Concluída", "Cancelada"],
  "stockMovements.kind": ["Entrada", "Saída", "Ajuste"],
  "appointments.status": APPOINTMENT_STATUSES,
  "evaluations.type": ["Odonto", "Orto", "Prótese", "Implante"],
};

/** Valor inicial ao criar (o mesmo padrão do banco), já selecionado. */
export const SELECT_DEFAULTS: Record<string, string> = {
  "financialAccounts.kind": "Conta",
  "financialTransactions.status": "Pendente",
  "installments.kind": "Receber",
  "installments.status": "Pendente",
  "agreements.status": "Ativo",
  "leads.status": "Novo",
  "digitalSignatures.status": "Pendente",
  "invoices.status": "Emitida",
  "smsCampaigns.status": "Ativa",
  "appointments.status": "Agendado",
};
