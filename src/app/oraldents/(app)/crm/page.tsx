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

const BLOCKS = ["Dashboard", "Cadastro Leads", "Painéis"];
const LEAD_COLS = [{ key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" }, { key: "status", label: "Status" }];
const LEAD_FIELDS = [{ key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" }, { key: "interest", label: "Interesse" }, { key: "status", label: "Status" }];

function CrmPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  return (
    <div>
      <SectionHeader title="CRM" icon={<ModuleIcon slug="crm" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable model="leads" columns={LEAD_COLS} createLabel="Novo Lead" fields={LEAD_FIELDS} />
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
export default function CrmPageWrapper() {
  return (
    <Suspense>
      <CrmPage />
    </Suspense>
  );
}
