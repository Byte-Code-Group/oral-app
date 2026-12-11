"use client";
import { useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import CrudOverlay from "@/components/CrudOverlay";

const BLOCKS = ["Nota Fiscal Serviço da Matriz", "Nota Fiscal Produto", "Planos N F Disponíveis", "Nota Fiscal Serviço Avulsa"];
const INV_COLS = [{ key: "number", label: "Número" }, { key: "clientName", label: "Cliente" }, { key: "total", label: "Total" }, { key: "status", label: "Status" }];
const INV_FIELDS = [{ key: "number", label: "Número" }, { key: "clientName", label: "Cliente" }, { key: "total", label: "Total", type: "number" }, { key: "status", label: "Status" }];
const PRICE_COLS = [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }];
const PRICE_FIELDS = [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }];

export default function NfePage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const isPrice = active === "Planos N F Disponíveis";
  return (
    <div>
      <SectionHeader title="Emissão de NF-e" icon={<ModuleIcon slug="nfe" size={20} />} />
      <BlockHub blocks={BLOCKS} onSelect={setActive} />
      <VoltarButton />
      {active && (
        <CrudOverlay
          title={active}
          model={isPrice ? "priceTables" : "invoices"}
          columns={isPrice ? PRICE_COLS : INV_COLS}
          createLabel={isPrice ? "Novo Plano" : "Nova Nota"}
          fields={isPrice ? PRICE_FIELDS : INV_FIELDS}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}
