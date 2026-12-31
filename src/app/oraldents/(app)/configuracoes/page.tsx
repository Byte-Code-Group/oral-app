"use client";
import { Suspense } from "react";
import { ModuleIcon } from "@/components/icons";
import { CONFIG_TABS as TABS } from "@/lib/modules";
import { useTabBlock } from "@/lib/useTabBlock";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import { Units, Specialties, Professionals } from "@/components/config-estoque/ConfigBase";
import { Permissions, SystemOptions } from "@/components/config-estoque/Permissoes";
import { QuestionTemplates, ReferenceList } from "@/components/config-estoque/Questionarios";
import { MessageModels, SmsCampaigns } from "@/components/config-estoque/Mensagens";
import { SignatureManager } from "@/components/config-estoque/Assinatura";
import { Commissions, Chairs, AgendaConfig } from "@/components/config-estoque/ComissoesAgenda";
import {
  ProcedureBlock, SymbolsBlock, PackagesBlock, ProcedurePriceTable,
  AgreementsPlans, Blocks, TaxRate,
} from "@/components/config-estoque/Procedimentos";
import { Products } from "@/components/config-estoque/Estoque";

/**
 * Cada bloco de Configurações com função própria — nada de mesma tabela
 * com outro nome: modelo aplica, símbolo tem símbolo, combo tem itens,
 * tabela aplica preço, campanha gera disparo, assinatura assina.
 */
function BlockContent({ block }: { block: string }) {
  switch (block) {
    // Clínica
    case "Unidade Atendimento": return <Units />;
    case "Tabelas Auxiliares": return <Specialties />;
    case "Anamnese": return <QuestionTemplates kind="anamnese" />;
    case "Alíquota Impostos Retenção NF": return <TaxRate />;
    case "Prestadores": return <Professionals />;
    case "Permissões": return <Permissions />;
    case "Gastos Protéticos":
      return <ProcedureBlock scope="gastos-proteticos" expenseAction
        note="Custos de laboratório protético por item. Lançar despesa joga o valor no Financeiro como despesa pendente." />;
    case "Assinatura Responsável Unidade":
      return <SignatureManager scope="assinatura-responsavel-unidade"
        defaultTitle="Termo de responsabilidade da unidade"
        note="Documentos que o responsável pela unidade assina aqui, com desenho/texto, data e hash do conteúdo." />;
    case "Painel Comissões": return <Commissions />;
    case "Questionários": return <QuestionTemplates kind="questionarios" />;
    case "Assinatura Responsável Técnico":
      return <SignatureManager scope="assinatura-responsavel-tecnico"
        defaultTitle="Termo de responsabilidade técnica"
        note="Documentos que o responsável técnico assina aqui, com desenho/texto, data e hash do conteúdo." />;
    // Agenda
    case "Cadeiras": return <Chairs />;
    case "Agenda": return <AgendaConfig />;
    // Procedimentos
    case "Símbolos Gráficos":
      return <SymbolsBlock scope="simbolos-graficos"
        note="Símbolos usados nos gráficos/odontograma, cada um com seu significado." />;
    case "Procedimentos Genéricos":
      return <ProcedureBlock scope="procedimentos-genericos"
        note="Tabela principal de procedimentos — é dela que a Agenda e os combos puxam preço. Desativado sai do uso sem excluir." />;
    case "Combos Intervenções":
      return <PackagesBlock scope="combos-intervencoes" label="Combo"
        note="Pacote de procedimentos com preço fechado, comparado com a soma dos itens." />;
    case "Símbolos Diagrama":
      return <SymbolsBlock scope="simbolos-diagrama"
        note="Símbolos do diagrama dental, cada um com seu significado." />;
    case "Tabela Intervenções":
      return <ProcedureBlock scope="tabela-intervencoes"
        note="Intervenções e seus preços, em lista própria separada dos procedimentos genéricos." />;
    case "Convênios Planos": return <AgreementsPlans />;
    case "Clubes":
      return <PackagesBlock scope="clubes" label="Clube"
        note="Clube de vantagens: procedimentos inclusos e preço do clube comparado com a soma." />;
    case "Tabela Protéticos":
      return <ProcedurePriceTable scope="tabela-proteticos"
        note="Preços protéticos por procedimento." />;
    case "Tabela Radiologias":
      return <ProcedureBlock scope="tabela-radiologias"
        note="Exames de radiologia e seus preços, em lista própria." />;
    case "Componentes Implante":
      return <ProcedureBlock scope="componentes-implante"
        note="Componentes de implante (pilar, parafuso, cicatrizador...) com preço e bônus." />;
    case "Tabela Materiais": return <Products category="Material" />;
    case "Tabela Implantes":
      return <ProcedureBlock scope="tabela-implantes"
        note="Implantes e seus preços, em lista própria." />;
    case "Cadastro Bloqueios Dentalvidas": return <Blocks />;
    case "Grupo Taxas Procedimentos Genéricos":
      return <ProcedurePriceTable scope="grupo-taxas-procedimentos-genericos"
        note="Grupos de taxas/preços dos procedimentos genéricos." />;
    // Sistema
    case "Opções Sistema": return <SystemOptions />;
    case "Triagem": return <QuestionTemplates kind="triagem" />;
    case "Medicamentos": return <Products category="Medicamento" />;
    case "Restrições Terapêuticas": return <ReferenceList kind="restricoes-terapeuticas" />;
    case "Doenças": return <ReferenceList kind="doencas" />;
    // Rotinas Diárias
    case "Campanha S M S": return <SmsCampaigns />;
    case "Modelos de Mensagem": return <MessageModels kind="modelos-de-mensagem" />;
    case "Contextos": return <MessageModels kind="contextos" />;
    default:
      return <p className="empty-state">Bloco sem conteúdo configurado.</p>;
  }
}

function ConfigPage() {
  const [tab, block, open] = useTabBlock(TABS);

  return (
    <div>
      <SectionHeader title="Configurações" icon={<ModuleIcon slug="configuracoes" size={20} />} />
      <div className="tab-group flex-wrap">
        {Object.keys(TABS).map((k) => (
          <button key={k} onClick={() => { open(k); }}
            className={`tab-pill ${tab === k ? "active" : ""}`}>
            {k}
          </button>
        ))}
      </div>
      {block ? (
        <div className="mt-6">
          <InlineBlock title={block} onBack={() => open(tab)}>
            <BlockContent key={block} block={block} />
          </InlineBlock>
        </div>
      ) : (
        <>
          <div className="mt-6">
            <BlockHub blocks={TABS[tab]} onSelect={(b) => open(tab, b)} />
          </div>
          <VoltarButton />
        </>
      )}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function ConfigPageWrapper() {
  return (
    <Suspense>
      <ConfigPage />
    </Suspense>
  );
}
