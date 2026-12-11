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

const BLOCKS = ["Atestados", "Receitas", "Imprime Documentos", "Anexar Documentos", "Contratos"];
const DOC_COLS = [{ key: "title", label: "Título" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }];
const DOC_FIELDS = [{ key: "title", label: "Título" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }, { key: "fileName", label: "Arquivo" }];

function DocumentosPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const isAtestado = active === "Atestados";

  return (
    <div>
      <SectionHeader title="Documentos" icon={<ModuleIcon slug="documentos" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable
            model="documents"
            columns={DOC_COLS}
            createLabel={isAtestado ? "Novo Atestado" : "Novo Documento"}
            fields={DOC_FIELDS}
            kindFilter={isAtestado ? "Atestado" : undefined}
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
export default function DocumentosPageWrapper() {
  return (
    <Suspense>
      <DocumentosPage />
    </Suspense>
  );
}
