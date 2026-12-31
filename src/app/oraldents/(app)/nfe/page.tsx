"use client";
import { Suspense } from "react";
import { useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import CrudTable from "@/components/CrudTable";

const BLOCKS = ["Nota Fiscal Serviço da Matriz", "Nota Fiscal Produto", "Planos N F Disponíveis", "Nota Fiscal Serviço Avulsa"];
const INV_COLS = [{ key: "number", label: "Número" }, { key: "clientName", label: "Cliente" }, { key: "total", label: "Total" }, { key: "status", label: "Status" }];
const INV_FIELDS = [{ key: "number", label: "Número" }, { key: "clientName", label: "Cliente" }, { key: "total", label: "Total", type: "number" }, { key: "installment", label: "Parcela (ex.: 1/3)" }, { key: "dueDate", label: "Vencimento", type: "date" }, { key: "status", label: "Status" }];
const PRICE_COLS = [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço" }];
const PRICE_FIELDS = [{ key: "name", label: "Nome" }, { key: "procedureName", label: "Procedimento" }, { key: "price", label: "Preço", type: "number" }];

function NfePage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const isPrice = active === "Planos N F Disponíveis";
  const scopeByBlock: Record<string, string> = {
    "Nota Fiscal Serviço da Matriz": "nf-servico-matriz",
    "Nota Fiscal Produto": "nf-produto",
    "Nota Fiscal Serviço Avulsa": "nf-servico-avulsa",
    "Planos N F Disponíveis": "planos-nf-disponiveis",
  };
  return (
    <div>
      <SectionHeader title="Emissão de NF-e" icon={<ModuleIcon slug="nfe" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable
            key={active}
            scopeFilter={active ? scopeByBlock[active] : undefined}
            model={isPrice ? "priceTables" : "invoices"}
            columns={isPrice ? PRICE_COLS : INV_COLS}
            createLabel={isPrice ? "Novo Plano" : "Nova Nota"}
            fields={isPrice ? PRICE_FIELDS : INV_FIELDS}
          />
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

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function NfePageWrapper() {
  return (
    <Suspense>
      <NfePage />
    </Suspense>
  );
}
