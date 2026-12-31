
export type ModuleDef = { slug: string; name: string; desc: string; newTab?: boolean; href?: string; beta?: boolean };
// newTab aqui é SÓ o indicador visual ↗ do cartão (a plataforma mostra esse selo em
// Agenda, Desempenho, NPS, BI e Painel Atendimento); a navegação é sempre na mesma aba.
export const MODULES: ModuleDef[] = [
  { slug: "clientes", name: "Clientes", desc: "Cadastro, visualização ou alteração de dados pessoais de clientes." },
  { slug: "agenda", name: "Agenda", desc: "Agenda do dia e agenda de clientes.", href: "/oraldents/agenda" },
  { slug: "documentos", name: "Documentos", desc: "Atestados, receitas, imprimir documentos e editor de textos." },
  { slug: "convenio", name: "Convênio", desc: "Convênios a receber e planos." },
  { slug: "financeiro", name: "Financeiro", desc: "Prestação de contas, balanços, débitos, créditos..." },
  { slug: "configuracoes", name: "Configurações", desc: "Clínica, agenda, procedimentos e sistema." },
  { slug: "relatorios", name: "Relatórios", desc: "Captação, agendamentos, orçamentos, tratamentos, financeiros..." },
  { slug: "captacao", name: "Captação", desc: "Gestão de captação e leads comerciais." },
  { slug: "desempenho", name: "Desempenho", desc: "Acompanhamento de desempenho e metas." },
  { slug: "nps", name: "NPS", desc: "Pesquisa de satisfação e net promoter score.", href: "/oraldents/nps" },
  { slug: "bi", name: "BI", desc: "Indicadores e painéis de business intelligence.", href: "/oraldents/bi" },
  { slug: "estoque", name: "Estoque", desc: "Controle de produtos, fornecedores e movimentações de estoque." },
  { slug: "nfe", name: "Emissão de NF-e", desc: "Notas fiscais para venda de produtos e serviços.", beta: true },
  { slug: "painel-atendimento", name: "Painel Atendimento", desc: "Painel de acompanhamento de atendimentos do dia.", href: "/oraldents/painel-atendimento" },
  { slug: "crm", name: "CRM", desc: "Gestão de relacionamento com clientes e funil comercial.", beta: true },
  { slug: "assinaturas", name: "Assinaturas Digitais", desc: "Controle e gerenciamento de Assinaturas de Documentos.", beta: true },
];
export const CONVENIO_BLOCKS = ["Convênios Receber","Convênios Planos","Contrato Oralvidas","Venda Contrato Oralvidas","Mensalidades Dentalvidas","Tratamentos Dentalvidas","Tratamentos Orto Dentalvidas","Relatório Recebimentos Dentalvidas","Relatório Pagamentos Dentalvidas","Relatório Geral Dentalvidas","Relatório Recebimento Mensalidades Dentalvidas Clinica","Prospecção Dentalvidas","Relatório Limpeza Bonificada Dentalvidas","Indicadores Plano Dentalvidas"];
export const FINANCEIRO_BLOCKS = ["Conta Corrente Clinica","Conta Corrente Crédito Cliente","Conta Corrente Cliente","Conta Corrente Prestador","Pagamento Premiação","Cobranças Recorrência","Vendas Pag Todos","Cartão Fidelidade","Cobranças","Mensalidade Contrato Oralvidas","Cobranças Dentalvidas","Cobranças Dentalvidas Pacientes Não Cobrados","Recebimento Mensalidade Dentalvidas","Boletos","Dashboard Financeiro"];
export const ESTOQUE_BLOCKS = ["Cadastro Fornecedor", "Controle Estoque", "Cadastro Produto", "Ajustes Programados", "Entrada X M L", "Grupo Taxas"];
export const NFE_BLOCKS = ["Configuração Fiscal", "Nota Fiscal Serviço da Matriz", "Nota Fiscal Produto", "Planos N F Disponíveis", "Nota Fiscal Serviço Avulsa"];
export const BI_BLOCKS = ["Indicadores", "Painel Supervisora", "Mapa Estratégico", "Campeonatos"];
export const NPS_BLOCKS = ["Dashboard", "Campanhas", "Responder Pesquisa", "Relatórios"];
export const PAINEL_BLOCKS = ["Atendimentos do Dia"];
export const CRM_BLOCKS = ["Dashboard", "Cadastro Leads", "Painéis"];
export const ASSINATURAS_BLOCKS = ["Gestão de Documentos", "Configurações"];
export const DOCUMENTOS_BLOCKS = ["Atestados", "Receitas", "Imprime Documentos", "Anexar Documentos", "Contratos"];
export const CAPTACAO_BLOCKS = ["Cadastrar Leads Redes Sociais", "Cadastrar Leads Comércio"];
export const BI_CATEGORIES = ["Agendamentos (%)","Acumulados","Agendamentos","Captacao Clientes","Orto - Controle","Convenios e Operadoras","Centro de Custos","DB","Cancel","Desc","Repet.","CallCenter","Dentalvidas","Financeiro Indicadores","Orto - Financeiro","Financeiro Geral","Indicacoes e Bonificacoes","Indices 10Dias","Indices 20 Dias","NPS & Treinamento","Venda Produto","Processos Internos","Venda Tratamento"];
export const CONFIG_TABS: Record<string, string[]> = {
  "Clínica": ["Unidade Atendimento", "Tabelas Auxiliares", "Anamnese", "Alíquota Impostos Retenção NF", "Prestadores", "Permissões", "Gastos Protéticos", "Assinatura Responsável Unidade", "Painel Comissões", "Questionários", "Assinatura Responsável Técnico"],
  "Agenda": ["Cadeiras", "Agenda"],
  "Procedimentos": ["Símbolos Gráficos", "Procedimentos Genéricos", "Combos Intervenções", "Símbolos Diagrama", "Tabela Intervenções", "Convênios Planos", "Clubes", "Tabela Protéticos", "Tabela Radiologias", "Componentes Implante", "Tabela Materiais", "Tabela Implantes", "Cadastro Bloqueios Dentalvidas", "Grupo Taxas Procedimentos Genéricos"],
  "Sistema": ["Opções Sistema", "Triagem", "Medicamentos", "Restrições Terapêuticas", "Doenças"],
  "Rotinas Diárias": ["Campanha S M S", "Modelos de Mensagem", "Contextos"],
};

export const RELATORIOS_TABS: Record<string, string[]> = {
  "Captação": ["Controle Leads", "Beeviral"],
  "Agendamentos": ["Marcação Cliente", "Efetivações Agendamento CRC", "Localizar Agendamento", "Novos Clientes", "Clientes Sem Agenda", "Tempo Atendimento", "Agendamentos CRC", "Radiografias Não Realizadas", "Agendamentos Confirmados Pelo Bot"],
  "Orç/Tratamentos": ["Comparativo Tabelas", "Tratamentos Ativos", "Indicações", "Controle Índices", "Clientes Cadastrados", "Tratamentos Concluídos", "Controle Retornos", "Radiografias Não Realizadas", "Procedimentos Genéricos", "Controle Efetivações", "Orçamentos Especialidade", "Consolidado do Dia", "Gastos Protéticos", "Gastos Radiológicos", "Projeto Escola Empresa", "Indicações Dentistas", "Finalização Automática Tratamentos", "Aniversário Clientes"],
  "Financeiro": ["Painel Lucro Anual", "Fatura Versus Despesas Franqueadora", "Clientes em Débito", "Consolidado do Dia", "Controle Débito", "Fatura Versus Despesas", "Venda Contratos O D C", "Centro Custos", "Controle Cancelamentos", "Cartão Fidelidade", "Previsão Créditos", "Cobranças Vencidas", "Controle Cheque Sem Fundo", "Venda Contrato Oralvidas", "Cobranças Dentalvidas por Motivo de Rejeição", "Nota Negócios Dentalvidas"],
  "Telefonia/SMS": ["Telefones Inválidos"],
  "SMS": ["Relatório S M S Completo"],
  "Autorizações": ["Autorização Ações Sócio", "Usuários Ativos"],
  "Estoque": ["Cadastro Produto"],
};

/** Subabas de cada módulo, mostradas expansíveis na barra lateral.
 *  A subaba abre o módulo direto no bloco (?sub=Nome) ou na aba
 *  (?aba=Nome) quando o módulo é organizado por abas. */
export type ModuleSub = { label: string; kind: "sub" | "aba" };
export const MODULE_SUBS: Record<string, ModuleSub[]> = {
  documentos: DOCUMENTOS_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  convenio: CONVENIO_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  financeiro: FINANCEIRO_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  captacao: CAPTACAO_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  estoque: ESTOQUE_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  nfe: NFE_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  crm: CRM_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  assinaturas: ASSINATURAS_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  bi: BI_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  nps: NPS_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  "painel-atendimento": PAINEL_BLOCKS.map((label) => ({ label, kind: "sub" as const })),
  configuracoes: Object.keys(CONFIG_TABS).map((label) => ({ label, kind: "aba" as const })),
  relatorios: Object.keys(RELATORIOS_TABS).map((label) => ({ label, kind: "aba" as const })),
};
export const BI_GROUPS = ["Inicial","Efet. Trat.","Caixa","Plano","% Satisfação","Cadastros","Indicação","Efet. Produtos","Agenda","CallCenter","Despesa","Captação","DB/Canc/Rep.","Outros"];
export const BI_SUBGROUPS = ["Análise Financeira Geral","Caixa","Captação","Clinica Geral","Convenios","Custos","Debitos & Descontos","Dentistas","Efetivação Produtos","Falhas operacionais","Fidelização de Ortodontia","Implantes","Indicação","Interna","N. Promissoria","Cobrança e Bonus","Negociação","Negociação e Efetivações","Ortodontia","Protese","Recepção - Processos","Recepção - Telefonia","Repetições","Satisfacao do Cliente","Supervisora - Caixa","Supervisora - Vendas","Supervisora Captação"];
