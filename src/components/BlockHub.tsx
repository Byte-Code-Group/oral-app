"use client";

export const BLOCK_ICONS: Record<string, string> = {
  "Atestados": "📜", "Receitas": "📝", "Imprime Documentos": "🖨️", "Anexar Documentos": "📎", "Contratos Franqueados": "📁",
  "Convênios Receber": "💰", "Convênios Planos": "📋", "Contrato Oralvidas": "📄", "Venda Contrato Oralvidas": "🛒", "Mensalidades Dentalvidas": "💳",
  "Tratamentos Dentalvidas": "🦷", "Tratamentos Orto Dentalvidas": "😁", "Relatório Recebimentos Dentalvidas": "📊", "Relatório Pagamentos Dentalvidas": "📊",
  "Relatório Geral Dentalvidas": "📊", "Relatório Recebimento Mensalidades Dentalvidas Clinica": "📊", "Prospecção Dentalvidas": "🎯",
  "Relatório Limpeza Bonificada Dentalvidas": "📊", "Indicadores Plano Dentalvidas": "📈",
  "Conta Corrente Clinica": "🏦", "Conta Corrente Crédito Cliente": "💳", "Conta Corrente Cliente": "👤", "Conta Corrente Prestador": "🩺",
  "Pagamento Premiação": "🏆", "Cobranças Recorrência": "🔁", "Vendas Pag Todos": "🧾", "Cartão Fidelidade": "💳", "Cobranças": "💰",
  "Mensalidade Contrato Oralvidas": "📄", "Cobranças Dentalvidas": "💰", "Cobranças Dentalvidas Pacientes Não Cobrados": "💰",
  "Recebimento Mensalidade Dentalvidas": "💰", "Boletos": "🧾", "Dashboard Financeiro": "📊",
  "Cadastro Fornecedor": "🏭", "Controle Estoque": "📦", "Cadastro Produto": "📄", "Ajustes Programados": "⚙️", "Entrada X M L": "📥", "Grupo Taxas": "💲",
  "Nota Fiscal Serviço da Matriz": "🧾", "Nota Fiscal Produto": "🧾", "Planos N F Disponíveis": "💲", "Nota Fiscal Serviço Avulsa": "🧾",
  "Dashboard": "💻", "Cadastro Leads": "🧲", "Painéis": "📊", "Gestão de Documentos": "📄", "Configurações": "⚙️",
  "Cadastrar Leads Redes Sociais": "📇", "Cadastrar Leads Comércio": "🏪",
  "Unidade Atendimento": "🏥", "Tabelas Auxiliares": "📋", "Anamnese": "📝", "Alíquota Impostos Retenção NF": "🧾",
  "Prestadores": "🩺", "Permissões": "🔐", "Gastos Protéticos": "🦷", "Assinatura Responsável Unidade": "✍️", "Painel Comissões": "📊",
  "Questionários": "❓", "Assinatura Responsável Técnico": "✍️", "Cadeiras": "🪑", "Agenda": "📅",
  "Símbolos Gráficos": "🔣", "Procedimentos Genéricos": "📋", "Combos Intervenções": "📦", "Símbolos Diagrama": "🔣",
  "Tabela Intervenções": "📋", "Clubes": "👥", "Tabela Protéticos": "📋", "Tabela Radiologias": "📋",
  "Componentes Implante": "🔩", "Tabela Materiais": "📋", "Tabela Implantes": "📋", "Cadastro Bloqueios Dentalvidas": "🔒",
  "Grupo Taxas Procedimentos Genéricos": "💲", "Opções Sistema": "⚙️", "Triagem": "🔍", "Medicamentos": "💊",
  "Restrições Terapêuticas": "⛔", "Doenças": "🦠", "Campanha S M S": "📱", "Modelos de Mensagem": "💬", "Contextos": "🏷️",
  "Cadastrar Novo Cliente": "👤", "Selecionar Cliente": "🔍",
};

export type HubBlock = { name: string; icon?: string; key?: string };

/** Hub genérico de blocos: cartões ≈157×162px, borda fina roxa, raio 12px,
 *  ícone rosa centralizado na metade superior, rótulo navy centralizado. */
export default function BlockHub({ blocks, onSelect }: { blocks: (string | HubBlock)[]; onSelect: (name: string) => void }) {
  return (
    <div className="flex flex-wrap gap-6">
      {blocks.map((b, i) => {
        const name = typeof b === "string" ? b : b.name;
        const key = (typeof b === "string" ? undefined : b.key) ?? `${name}-${i}`;
        const icon = (typeof b === "string" ? BLOCK_ICONS[name] : b.icon ?? BLOCK_ICONS[name]) ?? "▦";
        return (
          <button
            key={key}
            onClick={() => onSelect(name)}
            className="bg-white border border-primary rounded-[12px] flex flex-col items-center justify-center gap-3 hover:bg-lavender transition-colors px-2"
            style={{ width: 157, height: 162 }}
          >
            <span className="text-magenta leading-none" style={{ fontSize: 38 }} aria-hidden="true">{icon}</span>
            <span className="text-navy text-center leading-snug" style={{ fontSize: 16 }}>{name}</span>
          </button>
        );
      })}
    </div>
  );
}
