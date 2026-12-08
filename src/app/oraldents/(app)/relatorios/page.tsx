"use client";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import ReportView from "@/components/ReportView";

const TABS: Record<string, string[]> = {
  "Captação": ["Controle Leads", "Beeviral"],
  "Agendamentos": ["Marcação Cliente", "Efetivações Agendamento CRC", "Localizar Agendamento", "Novos Clientes", "Clientes Sem Agenda", "Tempo Atendimento", "Agendamentos CRC", "Radiografias Não Realizadas", "Agendamentos Confirmados Pelo Bot", "Agendamentos Confirmados Pelo Bot"],
  "Orç/Tratamentos": ["Comparativo Tabelas", "Tratamentos Ativos", "Indicações", "Controle Índices", "Clientes Cadastrados", "Tratamentos Concluídos", "Controle Retornos", "Radiografias Não Realizadas", "Radiografias Não Realizadas", "Procedimentos Genéricos", "Controle Efetivações", "Orçamentos Especialidade", "Consolidado do Dia", "Gastos Protéticos", "Gastos Radiológicos", "Projeto Escola Empresa", "Indicações Dentistas", "Finalização Automática Tratamentos", "Aniversário Clientes"],
  "Financeiro": ["Painel Lucro Anual", "Fatura Versus Despesas Franqueadora", "Clientes em Débito", "Consolidado do Dia", "Controle Débito", "Fatura Versus Despesas", "Venda Contratos O D C", "Centro Custos", "Controle Cancelamentos", "Cartão Fidelidade", "Previsão Créditos", "Cobranças Vencidas", "Controle Cheque Sem Fundo", "Venda Contrato Oralvidas", "Cobranças Dentalvidas por Motivo de Rejeição", "Nota Negócios Dentalvidas"],
  "Telefonia/SMS": ["Telefones Inválidos"],
  "SMS": ["Relatório S M S Completo"],
  "Autorizações": ["Autorização Ações Sócio", "Usuários Ativos"],
  "Estoque": ["Cadastro Produto"],
};

const MODEL_BY_TAB: Record<string, string> = {
  "Captação": "leads",
  "Agendamentos": "appointments",
  "Orç/Tratamentos": "clients",
  "Financeiro": "financialTransactions",
  "Telefonia/SMS": "smsCampaigns",
  "SMS": "smsCampaigns",
  "Autorizações": "users",
  "Estoque": "stockProducts",
};

export default function RelatoriosPage() {
  const [tab, setTab] = useState("Captação");
  const [block, setBlock] = useState<string | null>(null);

  return (
    <div>
      <SectionHeader title="Relatórios" icon={<ModuleIcon slug="relatorios" size={20} />} />
      <div className="flex gap-2 flex-wrap">
        {Object.keys(TABS).map((k) => (
          <button key={k} onClick={() => { setTab(k); setBlock(null); }}
            className="px-4 font-semibold"
            style={{ height: 40, borderRadius: 12, background: tab === k ? "#2563EB" : "#EDEDED", color: tab === k ? "#fff" : "#6b7280" }}>
            {k}
          </button>
        ))}
      </div>
      {block ? (
        <div className="mt-6">
          <button className="btn-ghost mb-5 inline-flex items-center gap-2" onClick={() => setBlock(null)}><ArrowLeft size={16} />Voltar</button>
          <h2 className="text-lg text-slate-900 font-bold mb-5">{block}</h2>
          <ReportView block={block} model={MODEL_BY_TAB[tab]} />
          <VoltarButton />
        </div>
      ) : (
        <div className="mt-6">
          <BlockHub blocks={TABS[tab]} onSelect={setBlock} />
          <VoltarButton />
        </div>
      )}
    </div>
  );
}
