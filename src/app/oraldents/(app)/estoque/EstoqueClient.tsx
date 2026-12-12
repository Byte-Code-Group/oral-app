"use client";
import { useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import CrudTable from "@/components/CrudTable";
import SecaoEstoqueModal from "@/components/SecaoEstoqueModal";

const BLOCKS = ["Cadastro Fornecedor", "Controle Estoque", "Cadastro Produto", "Ajustes Programados", "Entrada X M L", "Grupo Taxas"];

type Cfg = { model: string; cols: { key: string; label: string }[]; fields: { key: string; label: string; type?: string }[]; label: string; scope?: string };
const MODEL_BY_BLOCK: Record<string, Cfg> = {
  "Cadastro Fornecedor": { model: "suppliers", cols: [{ key: "name", label: "Nome" }, { key: "cnpj", label: "CNPJ" }, { key: "phone", label: "Telefone" }], fields: [{ key: "name", label: "Nome" }, { key: "cnpj", label: "CNPJ" }, { key: "phone", label: "Telefone" }], label: "Novo Fornecedor" },
  "Cadastro Produto": { model: "stockProducts", cols: [{ key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "quantity", label: "Qtd" }, { key: "price", label: "Preço" }], fields: [{ key: "code", label: "Código" }, { key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "quantity", label: "Quantidade", type: "number" }, { key: "price", label: "Preço", type: "number" }], label: "Novo Produto" },
  "Ajustes Programados": { model: "stockMovements", cols: [{ key: "productName", label: "Produto" }, { key: "kind", label: "Tipo" }, { key: "quantity", label: "Qtd" }, { key: "reason", label: "Motivo" }], fields: [{ key: "productName", label: "Produto" }, { key: "kind", label: "Tipo" }, { key: "quantity", label: "Quantidade", type: "number" }, { key: "reason", label: "Motivo" }], label: "Novo Ajuste", scope: "ajustes-programados" },
  "Entrada X M L": { model: "stockMovements", cols: [{ key: "productName", label: "Produto" }, { key: "kind", label: "Tipo" }, { key: "quantity", label: "Qtd" }, { key: "reason", label: "Motivo" }], fields: [{ key: "productName", label: "Produto" }, { key: "kind", label: "Tipo" }, { key: "quantity", label: "Quantidade", type: "number" }, { key: "reason", label: "Motivo" }], label: "Nova Entrada", scope: "entrada-xml" },
  "Grupo Taxas": { model: "priceTables", cols: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }], label: "Novo", scope: "grupo-taxas-estoque" },
};

export default function EstoqueClient({ units }: { units: { id: string; name: string }[] }) {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const cfg = active ? MODEL_BY_BLOCK[active] : undefined;
  return (
    <div>
      <SectionHeader title="Estoque" icon={<ModuleIcon slug="estoque" size={20} />} />
      {active === "Controle Estoque" ? (
        <SecaoEstoqueModal units={units} onClose={() => setActive(null)} />
      ) : active && cfg ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable key={active} model={cfg.model} columns={cfg.cols} createLabel={cfg.label} fields={cfg.fields} scopeFilter={cfg.scope} />
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={BLOCKS} onSelect={setActive} />
          <VoltarButton />
        </>
      )}
    </div>
  );
}
