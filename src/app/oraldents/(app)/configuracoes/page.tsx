"use client";
import { useState } from "react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import CrudOverlay from "@/components/CrudOverlay";

const TABS: Record<string, string[]> = {
  "Clínica": ["Unidade Atendimento", "Tabelas Auxiliares", "Anamnese", "Alíquota Impostos Retenção NF", "Prestadores", "Permissões", "Gastos Protéticos", "Assinatura Responsável Unidade", "Painel Comissões", "Questionários", "Assinatura Responsável Técnico"],
  "Agenda": ["Cadeiras", "Agenda"],
  "Procedimentos": ["Símbolos Gráficos", "Procedimentos Genéricos", "Combos Intervenções", "Símbolos Diagrama", "Tabela Intervenções", "Convênios Planos", "Clubes", "Tabela Protéticos", "Tabela Radiologias", "Componentes Implante", "Tabela Materiais", "Tabela Implantes", "Cadastro Bloqueios Dentalvidas", "Grupo Taxas Procedimentos Genéricos"],
  "Sistema": ["Opções Sistema", "Triagem", "Medicamentos", "Restrições Terapêuticas", "Doenças"],
  "Rotinas Diárias": ["Campanha S M S", "Modelos de Mensagem", "Contextos"],
};

type Cfg = { model: string; cols: { key: string; label: string }[]; fields: { key: string; label: string; type?: string }[]; label: string };
const NAME_COLS = [{ key: "name", label: "Nome" }];
const NAME_FIELDS = [{ key: "name", label: "Nome" }];

const MODEL_BY_BLOCK: Record<string, Cfg> = {
  "Unidade Atendimento": { model: "units", cols: NAME_COLS, fields: NAME_FIELDS, label: "Nova Unidade" },
  "Tabelas Auxiliares": { model: "specialties", cols: NAME_COLS, fields: NAME_FIELDS, label: "Novo" },
  "Anamnese": { model: "documentTemplates", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }], label: "Novo" },
  "Alíquota Impostos Retenção NF": { model: "priceTables", cols: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Prestadores": { model: "professionals", cols: [{ key: "name", label: "Nome" }, { key: "cro", label: "CRO" }], fields: [{ key: "name", label: "Nome" }, { key: "cro", label: "CRO" }], label: "Novo Prestador" },
  "Permissões": { model: "users", cols: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }], fields: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }], label: "Novo Usuário" },
  "Gastos Protéticos": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Assinatura Responsável Unidade": { model: "digitalSignatures", cols: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], fields: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], label: "Novo" },
  "Painel Comissões": { model: "financialTransactions", cols: [{ key: "description", label: "Descrição" }, { key: "amount", label: "Valor" }, { key: "status", label: "Status" }], fields: [{ key: "description", label: "Descrição" }, { key: "amount", label: "Valor", type: "number" }, { key: "status", label: "Status" }], label: "Novo" },
  "Questionários": { model: "evaluations", cols: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], label: "Novo" },
  "Assinatura Responsável Técnico": { model: "digitalSignatures", cols: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], fields: [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }], label: "Novo" },
  "Cadeiras": { model: "chairs", cols: NAME_COLS, fields: NAME_FIELDS, label: "Nova Cadeira" },
  "Agenda": { model: "appointments", cols: [{ key: "time", label: "Hora" }, { key: "status", label: "Status" }, { key: "procedureName", label: "Procedimento" }], fields: [{ key: "time", label: "Hora" }, { key: "status", label: "Status" }, { key: "procedureName", label: "Procedimento" }], label: "Novo Agendamento" },
  "Símbolos Gráficos": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], label: "Novo" },
  "Procedimentos Genéricos": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Combos Intervenções": { model: "packages", cols: NAME_COLS, fields: NAME_FIELDS, label: "Novo" },
  "Símbolos Diagrama": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], label: "Novo" },
  "Tabela Intervenções": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Convênios Planos": { model: "agreements", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], label: "Novo" },
  "Clubes": { model: "packages", cols: NAME_COLS, fields: NAME_FIELDS, label: "Novo" },
  "Tabela Protéticos": { model: "priceTables", cols: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Tabela Radiologias": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Componentes Implante": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }], label: "Novo" },
  "Tabela Materiais": { model: "stockProducts", cols: [{ key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Qtd" }], fields: [{ key: "code", label: "Código" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Quantidade", type: "number" }], label: "Novo" },
  "Tabela Implantes": { model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Cadastro Bloqueios Dentalvidas": { model: "agreements", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }], label: "Novo" },
  "Grupo Taxas Procedimentos Genéricos": { model: "priceTables", cols: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }], label: "Novo" },
  "Opções Sistema": { model: "users", cols: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }], fields: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }], label: "Novo Usuário" },
  "Triagem": { model: "evaluations", cols: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }], label: "Novo" },
  "Medicamentos": { model: "stockProducts", cols: [{ key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Qtd" }], fields: [{ key: "code", label: "Código" }, { key: "name", label: "Nome" }, { key: "quantity", label: "Quantidade", type: "number" }], label: "Novo" },
  "Restrições Terapêuticas": { model: "documentTemplates", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }], label: "Novo" },
  "Doenças": { model: "documentTemplates", cols: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }], fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }], label: "Novo" },
  "Campanha S M S": { model: "smsCampaigns", cols: [{ key: "name", label: "Nome" }, { key: "status", label: "Status" }], fields: [{ key: "name", label: "Nome" }, { key: "message", label: "Mensagem" }, { key: "status", label: "Status" }], label: "Nova Campanha" },
  "Modelos de Mensagem": { model: "messageTemplates", cols: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], fields: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], label: "Novo Modelo" },
  "Contextos": { model: "messageTemplates", cols: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], fields: [{ key: "name", label: "Nome" }, { key: "content", label: "Conteúdo" }], label: "Novo Contexto" },
};

export default function ConfigPage() {
  const [tab, setTab] = useState("Clínica");
  const [block, setBlock] = useState<string | null>(null);
  const cfg = block ? MODEL_BY_BLOCK[block] : undefined;

  return (
    <div>
      <SectionHeader title="Configurações" icon={<ModuleIcon slug="configuracoes" size={20} />} />
      <div className="flex gap-2 flex-wrap">
        {Object.keys(TABS).map((k) => (
          <button key={k} onClick={() => { setTab(k); setBlock(null); }}
            className="px-4 font-semibold"
            style={{
              height: 40, borderRadius: 12,
              background: tab === k ? "#2563EB" : "#EDEDED",
              color: tab === k ? "#fff" : "#6b7280",
            }}>
            {k}
          </button>
        ))}
      </div>
      <div className="mt-6">
        <BlockHub blocks={TABS[tab]} onSelect={setBlock} />
      </div>
      <VoltarButton />
      {block && cfg && (
        <CrudOverlay title={block} model={cfg.model} columns={cfg.cols} createLabel={cfg.label} fields={cfg.fields} onClose={() => setBlock(null)} />
      )}
    </div>
  );
}
