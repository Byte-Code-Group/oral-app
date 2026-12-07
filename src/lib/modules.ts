
export type ModuleDef = { slug: string; name: string; desc: string; newTab?: boolean; href?: string };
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
  { slug: "nfe", name: "Emissão de NF-e (Beta)", desc: "Notas fiscais para venda de produtos e serviços." },
  { slug: "painel-atendimento", name: "Painel Atendimento", desc: "Painel de acompanhamento de atendimentos em tempo real.", newTab: true, href: "/pdv/login" },
  { slug: "crm", name: "CRM (Beta)", desc: "Gestão de relacionamento com clientes e funil comercial." },
  { slug: "assinaturas", name: "Assinaturas Digitais (Beta)", desc: "Controle e gerenciamento de Assinaturas de Documentos." },
];
export const CONVENIO_BLOCKS = ["Dentalvidas Acompanhamento","Dentalvidas Cadastro","Dentalvidas Cobrança","Dentalvidas Exportar","Oralvidas Acompanhamento","Oralvidas Cadastro","Oralvidas Cobrança","Oralvidas Exportar","Bpa (SIA) Cadastro","Bpa (SIA) Gerar Bpa","Bpa (SIA) Exportar","P.A. Dentalvidas Acompanhamento","P.A. Dentalvidas Cadastro","P.A. Dentalvidas Exportar"];
export const FINANCEIRO_BLOCKS = ["Dashboard Financeiro","Transações","Faturar Atendimento","Prestação de Contas","Saldo por Cliente","Lançamento de Contas","Contas a Pagar","Contas a Receber","Recebimento de Assinatura","Cadastro de Contas","Cadastro de Despesas","Cadastro de Receitas","Saldo de Cartão","Parcelamento de Parcelas","Parcelas a Vencer"];
export const ESTOQUE_BLOCKS = ["Controle Estoque","Cadastro Produto","Movimentação Estoque","Cadastro Fornecedor","Cadastro Fabricante","Estoque mínimo"];
export const NFE_BLOCKS = ["Configurações","Notas Fiscais","Produto/Serviço","Clientes/Fornecedores"];
export const CRM_BLOCKS = ["Dashboard","Cadastro Leads","Painéis"];
export const ASSINATURAS_BLOCKS = ["Gestão de Documentos","Configurações"];
export const DOCUMENTOS_BLOCKS = ["Atestados","Receitas","Imprime Documentos","Anexar Documentos","Contratos Franqueados"];
export const CAPTACAO_BLOCKS = ["Cadastro Leads","Painel Controle de Leads"];
export const BI_CATEGORIES = ["Agendamentos (%)","Acumulados","Agendamentos","Captacao Clientes","Orto - Controle","Convenios e Operadoras","Centro de Custos","DB","Cancel","Desc","Repet.","CallCenter","Dentalvidas","Financeiro Indicadores","Orto - Financeiro","Financeiro Geral","Indicacoes e Bonificacoes","Indices 10Dias","Indices 20 Dias","NPS & Treinamento","Venda Produto","Processos Internos","Venda Tratamento"];
export const BI_GROUPS = ["Inicial","Efet. Trat.","Caixa","Plano","% Satisfação","Cadastros","Indicação","Efet. Produtos","Agenda","CallCenter","Despesa","Captação","DB/Canc/Rep.","Outros"];
export const BI_SUBGROUPS = ["Análise Financeira Geral","Caixa","Captação","Clinica Geral","Convenios","Custos","Debitos & Descontos","Dentistas","Efetivação Produtos","Falhas operacionais","Fidelização de Ortodontia","Implantes","Indicação","Interna","N. Promissoria","Cobrança e Bonus","Negociação","Negociação e Efetivações","Ortodontia","Protese","Recepção - Processos","Recepção - Telefonia","Repetições","Satisfacao do Cliente","Supervisora - Caixa","Supervisora - Vendas","Supervisora Captação"];
