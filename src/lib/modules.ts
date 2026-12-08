
export type ModuleDef = { slug: string; name: string; desc: string; newTab?: boolean; href?: string; beta?: boolean };
// newTab aqui é SÓ o indicador visual ↗ do cartão (a plataforma mostra esse selo em
// Agenda, Desempenho, NPS, BI e Painel Atendimento); a navegação é sempre na mesma aba.
export const MODULES: ModuleDef[] = [
  { slug: "clientes", name: "Clientes", desc: "Cadastro, visualização ou alteração de dados pessoais de clientes." },
  { slug: "agenda", name: "Agenda", desc: "Agenda do dia e agenda de clientes.", newTab: true, href: "/oraldents/agenda" },
  { slug: "documentos", name: "Documentos", desc: "Atestados, receitas, imprimir documentos e editor de textos." },
  { slug: "convenio", name: "Convênio", desc: "Convênios a receber e planos." },
  { slug: "financeiro", name: "Financeiro", desc: "Prestação de contas, balanços, débitos, créditos..." },
  { slug: "configuracoes", name: "Configurações", desc: "Clínica, agenda, procedimentos e sistema." },
  { slug: "relatorios", name: "Relatórios", desc: "Captação, agendamentos, orçamentos, tratamentos, financeiros..." },
  { slug: "captacao", name: "Captação", desc: "Gestão de captação e leads comerciais." },
  { slug: "desempenho", name: "Desempenho", desc: "Acompanhamento de desempenho e metas.", newTab: true },
  { slug: "nps", name: "NPS", desc: "Pesquisa de satisfação e net promoter score.", newTab: true, href: "/nps/login" },
  { slug: "bi", name: "BI", desc: "Indicadores e painéis de business intelligence.", newTab: true, href: "/bi/pages/login" },
  { slug: "estoque", name: "Estoque", desc: "Controle de produtos, fornecedores e movimentações de estoque." },
  { slug: "nfe", name: "Emissão de NF-e", desc: "Notas fiscais para venda de produtos e serviços.", beta: true },
  { slug: "painel-atendimento", name: "Painel Atendimento", desc: "Painel de acompanhamento de atendimentos em tempo real.", newTab: true, href: "/pdv/login" },
  { slug: "crm", name: "CRM", desc: "Gestão de relacionamento com clientes e funil comercial.", beta: true },
  { slug: "assinaturas", name: "Assinaturas Digitais", desc: "Controle e gerenciamento de Assinaturas de Documentos.", beta: true },
];
export const CONVENIO_BLOCKS = ["Convênios Receber","Convênios Planos","Contrato Oralvidas","Venda Contrato Oralvidas","Mensalidades Dentalvidas","Tratamentos Dentalvidas","Tratamentos Orto Dentalvidas","Relatório Recebimentos Dentalvidas","Relatório Pagamentos Dentalvidas","Relatório Geral Dentalvidas","Relatório Recebimento Mensalidades Dentalvidas Clinica","Prospecção Dentalvidas","Relatório Limpeza Bonificada Dentalvidas","Indicadores Plano Dentalvidas"];
export const FINANCEIRO_BLOCKS = ["Conta Corrente Clinica","Conta Corrente Crédito Cliente","Conta Corrente Cliente","Conta Corrente Prestador","Pagamento Premiação","Cobranças Recorrência","Vendas Pag Todos","Cartão Fidelidade","Cobranças","Mensalidade Contrato Oralvidas","Cobranças Dentalvidas","Cobranças Dentalvidas Pacientes Não Cobrados","Recebimento Mensalidade Dentalvidas","Boletos","Dashboard Financeiro"];
export const ESTOQUE_BLOCKS = ["Cadastro Fornecedor", "Controle Estoque", "Cadastro Produto", "Ajustes Programados", "Entrada X M L", "Grupo Taxas"];
export const NFE_BLOCKS = ["Nota Fiscal Serviço da Matriz", "Nota Fiscal Produto", "Planos N F Disponíveis", "Nota Fiscal Serviço Avulsa"];
export const CRM_BLOCKS = ["Dashboard", "Cadastro Leads", "Painéis"];
export const ASSINATURAS_BLOCKS = ["Gestão de Documentos", "Configurações"];
export const DOCUMENTOS_BLOCKS = ["Atestados", "Receitas", "Imprime Documentos", "Anexar Documentos", "Contratos"];
export const CAPTACAO_BLOCKS = ["Cadastrar Leads Redes Sociais", "Cadastrar Leads Comércio"];
export const BI_CATEGORIES = ["Agendamentos (%)","Acumulados","Agendamentos","Captacao Clientes","Orto - Controle","Convenios e Operadoras","Centro de Custos","DB","Cancel","Desc","Repet.","CallCenter","Dentalvidas","Financeiro Indicadores","Orto - Financeiro","Financeiro Geral","Indicacoes e Bonificacoes","Indices 10Dias","Indices 20 Dias","NPS & Treinamento","Venda Produto","Processos Internos","Venda Tratamento"];
export const BI_GROUPS = ["Inicial","Efet. Trat.","Caixa","Plano","% Satisfação","Cadastros","Indicação","Efet. Produtos","Agenda","CallCenter","Despesa","Captação","DB/Canc/Rep.","Outros"];
export const BI_SUBGROUPS = ["Análise Financeira Geral","Caixa","Captação","Clinica Geral","Convenios","Custos","Debitos & Descontos","Dentistas","Efetivação Produtos","Falhas operacionais","Fidelização de Ortodontia","Implantes","Indicação","Interna","N. Promissoria","Cobrança e Bonus","Negociação","Negociação e Efetivações","Ortodontia","Protese","Recepção - Processos","Recepção - Telefonia","Repetições","Satisfacao do Cliente","Supervisora - Caixa","Supervisora - Vendas","Supervisora Captação"];
