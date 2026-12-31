"use client";
import { Suspense } from "react";
import { ModuleIcon } from "@/components/icons";
import { CONFIG_TABS as TABS } from "@/lib/modules";
import { useTabBlock } from "@/lib/useTabBlock";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import CrudTable from "@/components/CrudTable";

type Cfg = { model: string; cols: { key: string; label: string }[]; fields: { key: string; label: string; type?: string }[]; label: string; scope?: string; category?: string };
const NAME_COLS = [{ key: "name", label: "Nome" }];
const NAME_FIELDS = [{ key: "name", label: "Nome" }];

const MODEL_BY_BLOCK: Record<string, Cfg> = {
  "Unidade Atendimento": { model: "units", cols: NAME_COLS, fields: NAME_FIELDS, label: "Nova Unidade" },
  "Tabelas Auxiliares": { model: "specialties", cols: NAME_COLS, fields: NAME_FIELDS, label: "Novo" },
  "Anamnese": { model: "documentTemplates", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }], label: "Novo", scope: "anamnese" },
  "Alíquota Impostos Retenção NF": { model: "priceTables", cols: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "aliquota-impostos-retencao-nf" },
  "Prestadores": { model: "professionals", cols: [{ key: "name", label: "Nome" }, { key: "cro", label: "CRO" }], fields: [{ key: "name", label: "Nome" }, { key: "cro", label: "CRO" }], label: "Novo Prestador" },
  "Permissões": { model: "users", cols: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }, { key: "unitNames", label: "Unidades" }], fields: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }, { key: "password", label: "Senha", type: "password" }, { key: "unitIds", label: "Unidades que acessa", type: "units" }], label: "Novo Usuário" },
  "Gastos Protéticos": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "gastos-proteticos" },
  "Assinatura Responsável Unidade": { model: "digitalSignatures", cols: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], fields: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], label: "Novo", scope: "assinatura-responsavel-unidade" },
  "Painel Comissões": { model: "financialTransactions", cols: [{ key: "description", label: "Descrição" }, { key: "amount", label: "Valor" }, { key: "status", label: "Status" }], fields: [{ key: "description", label: "Descrição" }, { key: "kind", label: "Tipo (Receita/Despesa)" }, { key: "amount", label: "Valor", type: "number" }, { key: "status", label: "Status" }], label: "Novo", scope: "painel-comissoes" },
  "Questionários": { model: "evaluations", cols: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], label: "Novo", scope: "questionarios" },
  "Assinatura Responsável Técnico": { model: "digitalSignatures", cols: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], fields: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], label: "Novo", scope: "assinatura-responsavel-tecnico" },
  "Cadeiras": { model: "chairs", cols: NAME_COLS, fields: NAME_FIELDS, label: "Nova Cadeira" },
  "Agenda": { model: "appointments", cols: [{ key: "date", label: "Data" }, { key: "time", label: "Hora" }, { key: "status", label: "Status" }, { key: "procedureName", label: "Procedimento" }], fields: [{ key: "date", label: "Data", type: "date" }, { key: "time", label: "Hora", type: "time" }, { key: "status", label: "Status" }, { key: "procedureName", label: "Procedimento" }], label: "Novo Agendamento" },
  "Símbolos Gráficos": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], label: "Novo", scope: "simbolos-graficos" },
  "Procedimentos Genéricos": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "procedimentos-genericos" },
  "Combos Intervenções": { model: "packages", cols: NAME_COLS, fields: NAME_FIELDS, label: "Novo", scope: "combos-intervencoes" },
  "Símbolos Diagrama": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], label: "Novo", scope: "simbolos-diagrama" },
  "Tabela Intervenções": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "tabela-intervencoes" },
  "Convênios Planos": { model: "agreements", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], label: "Novo", scope: "convenios-planos" },
  "Clubes": { model: "packages", cols: NAME_COLS, fields: NAME_FIELDS, label: "Novo", scope: "clubes" },
  "Tabela Protéticos": { model: "priceTables", cols: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "tabela-proteticos" },
  "Tabela Radiologias": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "tabela-radiologias" },
  "Componentes Implante": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], label: "Novo", scope: "componentes-implante" },
  "Tabela Materiais": { model: "stockProducts", cols: [{ key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Qtd" }], fields: [{ key: "code", label: "Código" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Quantidade", type: "number" }], label: "Novo", category: "Material" },
  "Tabela Implantes": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "tabela-implantes" },
  "Cadastro Bloqueios Dentalvidas": { model: "agreements", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], label: "Novo", scope: "cadastro-bloqueios-dentalvidas" },
  "Grupo Taxas Procedimentos Genéricos": { model: "priceTables", cols: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "grupo-taxas-procedimentos-genericos" },
  "Opções Sistema": { model: "users", cols: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }, { key: "unitNames", label: "Unidades" }], fields: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }, { key: "password", label: "Senha", type: "password" }, { key: "unitIds", label: "Unidades que acessa", type: "units" }], label: "Novo Usuário" },
  "Triagem": { model: "evaluations", cols: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], label: "Novo", scope: "triagem" },
  "Medicamentos": { model: "stockProducts", cols: [{ key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Qtd" }], fields: [{ key: "code", label: "Código" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Quantidade", type: "number" }], label: "Novo", category: "Medicamento" },
  "Restrições Terapêuticas": { model: "documentTemplates", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }], label: "Novo", scope: "restricoes-terapeuticas" },
  "Doenças": { model: "documentTemplates", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }], label: "Novo", scope: "doencas" },
  "Campanha S M S": { model: "smsCampaigns", cols: [{ key: "name", label: "Nome" }, { key: "status", label: "Status" }], fields: [{ key: "name", label: "Nome" }, { key: "message", label: "Mensagem" }, { key: "status", label: "Status" }], label: "Nova Campanha" },
  "Modelos de Mensagem": { model: "messageTemplates", cols: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], fields: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], label: "Novo Modelo", scope: "modelos-de-mensagem" },
  "Contextos": { model: "messageTemplates", cols: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], fields: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], label: "Novo Contexto", scope: "contextos" },
};

function ConfigPage() {
  const [tab, block, open] = useTabBlock(TABS);
  const cfg = block ? MODEL_BY_BLOCK[block] : undefined;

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
      {block && cfg ? (
        <div className="mt-6">
          <InlineBlock title={block} onBack={() => open(tab)}>
            <CrudTable key={block} model={cfg.model} columns={cfg.cols} createLabel={cfg.label} fields={cfg.fields} scopeFilter={cfg.scope} categoryFilter={cfg.category} />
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
