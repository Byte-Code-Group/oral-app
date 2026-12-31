"use client";
import { Suspense } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import { FiscalConfigPanel, Invoices, NfPlans } from "@/components/config-estoque/Nfe";

const BLOCKS = ["Configuração Fiscal", "Nota Fiscal Serviço da Matriz", "Nota Fiscal Produto", "Planos N F Disponíveis", "Nota Fiscal Serviço Avulsa"];
const SCOPE_BY_BLOCK: Record<string, string> = {
  "Nota Fiscal Serviço da Matriz": "nf-servico-matriz",
  "Nota Fiscal Produto": "nf-produto",
  "Nota Fiscal Serviço Avulsa": "nf-servico-avulsa",
};

function NfePage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  return (
    <div>
      <SectionHeader title="Emissão de NF-e" icon={<ModuleIcon slug="nfe" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {active === "Configuração Fiscal"
            ? <FiscalConfigPanel />
            : active === "Planos N F Disponíveis"
              ? <NfPlans />
              : <Invoices key={active} scope={SCOPE_BY_BLOCK[active]} />}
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
