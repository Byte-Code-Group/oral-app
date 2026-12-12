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

const BLOCKS = ["Gestão de Documentos", "Configurações"];
const SIG_COLS = [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }];
const SIG_FIELDS = [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }];
const TPL_COLS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }];
const TPL_FIELDS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }];

function AssinaturasPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const isTpl = active === "Configurações";
  return (
    <div>
      <SectionHeader title="Assinaturas Digitais" icon={<ModuleIcon slug="assinaturas" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable
            key={active}
            scopeFilter={isTpl ? "assinaturas-configuracoes" : "gestao-documentos"}
            model={isTpl ? "documentTemplates" : "digitalSignatures"}
            columns={isTpl ? TPL_COLS : SIG_COLS}
            createLabel={isTpl ? "Novo Modelo" : "Novo Documento"}
            fields={isTpl ? TPL_FIELDS : SIG_FIELDS}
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
export default function AssinaturasPageWrapper() {
  return (
    <Suspense>
      <AssinaturasPage />
    </Suspense>
  );
}
