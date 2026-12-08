import {
  Activity, Archive, Armchair, ArrowDownToLine, BadgeDollarSign, Ban, Bot, Boxes, Briefcase,
  Building2, CalendarCheck, CalendarClock, CalendarDays, ChartColumn, ChartLine,
  ClipboardCheck, ClipboardList, Clock, Columns3, CreditCard, DollarSign,
  File, FilePlus2, FileSearch, FileSignature, FileText, HandCoins, Handshake,
  HeartPulse, IdCard, Landmark, Laptop, LayoutDashboard, Lock, Magnet, MessageCircle, MessageSquare,
  Monitor, Package, Paperclip, PenLine, Phone, Pill, Printer, Receipt,
  RefreshCw, ScrollText, Search, Settings, Shapes, ShoppingCart, SlidersHorizontal, Smile,
  Stethoscope, Store, Tag, Target, TrendingUp, TriangleAlert, Trophy, User,
  UserPlus, UserSearch, UserX, Users, Wallet, Wrench, Star, type LucideIcon,
} from "lucide-react";

/** Ícones rosa (#EF0077 via text-magenta) em traço fino, no estilo dos
 *  glifos da plataforma: um ícone por módulo e um por bloco. */

export function ModuleIcon({ slug, size = 35 }: { slug: string; size?: number }) {
  const Icon = MODULE_ICONS[slug] ?? LayoutDashboard;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}

const MODULE_ICONS: Record<string, LucideIcon> = {
  clientes: Users,
  agenda: CalendarDays,
  documentos: FileText,
  convenio: Handshake,
  financeiro: Wallet,
  configuracoes: Settings,
  relatorios: ChartColumn,
  captacao: Target,
  desempenho: TrendingUp,
  nps: Star,
  bi: ChartLine,
  estoque: Package,
  nfe: Receipt,
  "painel-atendimento": Monitor,
  crm: Briefcase,
  assinaturas: PenLine,
};

// (Star é importado no topo junto com os demais ícones.)

export function BlockIcon({ name, size = 38 }: { name: string; size?: number }) {
  const Icon = BLOCK_ICONS[name] ?? fallbackIcon(name);
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}

function fallbackIcon(name: string): LucideIcon {
  if (/^Relatório/i.test(name)) return ChartColumn;
  if (/^Controle/i.test(name)) return SlidersHorizontal;
  if (/^Cadastro/i.test(name)) return FilePlus2;
  if (/^Tabela/i.test(name)) return ClipboardList;
  if (/^Dashboard/i.test(name)) return LayoutDashboard;
  if (/^Painel/i.test(name)) return Columns3;
  if (/Cobrança/i.test(name)) return DollarSign;
  if (/Mensalidade/i.test(name)) return CreditCard;
  if (/Tratamento/i.test(name)) return Stethoscope;
  if (/Convênio/i.test(name)) return Handshake;
  if (/Contrato/i.test(name)) return FileText;
  if (/Nota Fiscal/i.test(name)) return Receipt;
  if (/Boleto/i.test(name)) return Receipt;
  if (/Estoque/i.test(name)) return Package;
  if (/Fornecedor/i.test(name)) return Building2;
  if (/Produto/i.test(name)) return Archive;
  if (/Lead/i.test(name)) return Magnet;
  if (/Cliente/i.test(name)) return Users;
  if (/Agendamento/i.test(name)) return CalendarDays;
  if (/Documento/i.test(name)) return FileText;
  if (/Financeiro/i.test(name)) return Wallet;
  if (/Captação/i.test(name)) return Target;
  if (/Orto/i.test(name)) return Smile;
  if (/Dentalvidas/i.test(name)) return HeartPulse;
  return FileText;
}

const BLOCK_ICONS: Record<string, LucideIcon> = {
  "Atestados": ScrollText,
  "Receitas": ClipboardList,
  "Imprime Documentos": Printer,
  "Anexar Documentos": Paperclip,
  "Contratos": File,
  "Contratos Franqueados": File,
  "Convênios Receber": HandCoins,
  "Convênios Planos": ClipboardList,
  "Contrato Oralvidas": FileText,
  "Venda Contrato Oralvidas": ShoppingCart,
  "Mensalidades Dentalvidas": CreditCard,
  "Tratamentos Dentalvidas": Stethoscope,
  "Tratamentos Orto Dentalvidas": Smile,
  "Prospecção Dentalvidas": Target,
  "Indicadores Plano Dentalvidas": TrendingUp,
  "Conta Corrente Clinica": Landmark,
  "Conta Corrente Crédito Cliente": CreditCard,
  "Conta Corrente Cliente": User,
  "Conta Corrente Prestador": Stethoscope,
  "Pagamento Premiação": Trophy,
  "Cobranças Recorrência": RefreshCw,
  "Vendas Pag Todos": Receipt,
  "Cartão Fidelidade": CreditCard,
  "Cobranças": DollarSign,
  "Mensalidade Contrato Oralvidas": FileText,
  "Cobranças Dentalvidas": DollarSign,
  "Cobranças Dentalvidas Pacientes Não Cobrados": DollarSign,
  "Recebimento Mensalidade Dentalvidas": DollarSign,
  "Boletos": Receipt,
  "Dashboard Financeiro": ChartColumn,
  "Cadastro Fornecedor": Building2,
  "Controle Estoque": Package,
  "Cadastro Produto": Archive,
  "Ajustes Programados": Settings,
  "Entrada X M L": ArrowDownToLine,
  "Grupo Taxas": RefreshCw,
  "Nota Fiscal Serviço da Matriz": Receipt,
  "Nota Fiscal Produto": Receipt,
  "Planos N F Disponíveis": BadgeDollarSign,
  "Nota Fiscal Serviço Avulsa": FileText,
  "Dashboard": LayoutDashboard,
  "Cadastro Leads": Magnet,
  "Painéis": Columns3,
  "Gestão de Documentos": FileSignature,
  "Configurações": Settings,
  "Cadastrar Leads Redes Sociais": IdCard,
  "Cadastrar Leads Comércio": Store,
  "Unidade Atendimento": Building2,
  "Tabelas Auxiliares": ClipboardList,
  "Anamnese": ClipboardCheck,
  "Alíquota Impostos Retenção NF": Receipt,
  "Prestadores": Stethoscope,
  "Permissões": Lock,
  "Gastos Protéticos": Wrench,
  "Assinatura Responsável Unidade": PenLine,
  "Painel Comissões": ChartColumn,
  "Questionários": MessageCircle,
  "Assinatura Responsável Técnico": PenLine,
  "Cadeiras": Armchair,
  "Agenda": CalendarDays,
  "Símbolos Gráficos": Shapes,
  "Procedimentos Genéricos": ClipboardList,
  "Combos Intervenções": Boxes,
  "Símbolos Diagrama": Shapes,
  "Tabela Intervenções": ClipboardList,
  "Clubes": Users,
  "Tabela Protéticos": ClipboardList,
  "Tabela Radiologias": ClipboardList,
  "Componentes Implante": Wrench,
  "Tabela Materiais": ClipboardList,
  "Tabela Implantes": ClipboardList,
  "Cadastro Bloqueios Dentalvidas": Lock,
  "Grupo Taxas Procedimentos Genéricos": BadgeDollarSign,
  "Opções Sistema": Settings,
  "Triagem": Search,
  "Medicamentos": Pill,
  "Restrições Terapêuticas": Ban,
  "Doenças": Activity,
  "Campanha S M S": MessageSquare,
  "Modelos de Mensagem": MessageSquare,
  "Contextos": Tag,
  "Cadastrar Novo Cliente": UserPlus,
  "Selecionar Cliente": UserSearch,
  "Controle Leads": Target,
  "Beeviral": Target,
  "Marcação Cliente": CalendarClock,
  "Efetivações Agendamento CRC": CalendarCheck,
  "Localizar Agendamento": Search,
  "Novos Clientes": UserPlus,
  "Clientes Sem Agenda": UserX,
  "Tempo Atendimento": Clock,
  "Agendamentos CRC": CalendarDays,
  "Radiografias Não Realizadas": FileSearch,
  "Agendamentos Confirmados Pelo Bot": Bot,
  "Comparativo Tabelas": Columns3,
  "Controle Retornos": RefreshCw,
  "Controle Efetivações": ClipboardCheck,
  "Consolidado do Dia": ChartColumn,
  "Aniversário Clientes": Users,
  "Centro Custos": Landmark,
  "Previsão Créditos": TrendingUp,
  "Cobranças Vencidas": TriangleAlert,
  "Controle Cheque Sem Fundo": Ban,
  "Telefones Inválidos": Phone,
  "Relatório S M S Completo": MessageSquare,
  "Autorização Ações Sócio": Lock,
  "Usuários Ativos": Users,
};

export type { LucideIcon };
