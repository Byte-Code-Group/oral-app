"use client";
import { useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import CrudTable from "@/components/CrudTable";
import PatientSearchModal from "@/components/PatientSearchModal";
import NovoClienteForm, { type ClientRow } from "@/components/NovoClienteForm";

const BLOCKS = ["Atestados", "Receitas", "Imprime Documentos", "Anexar Documentos", "Contratos"];
const DOC_COLS = [{ key: "title", label: "Título" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }];
const DOC_FIELDS = [{ key: "title", label: "Título" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }, { key: "fileName", label: "Arquivo" }];

export default function DocumentosPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const [ficha, setFicha] = useState<ClientRow | null>(null);

  return (
    <div>
      <SectionHeader title="Documentos" icon={<ModuleIcon slug="documentos" size={20} />} />
      {active && active !== "Atestados" ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable model="documents" columns={DOC_COLS} createLabel="Novo Documento" fields={DOC_FIELDS} />
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={BLOCKS} onSelect={setActive} />
          <VoltarButton />
        </>
      )}

      {active === "Atestados" && (
        <PatientSearchModal
          onClose={() => setActive(null)}
          onSelect={(c) => { setActive(null); setFicha(c); }}
        />
      )}
      {ficha && (
        <NovoClienteForm
          initial={ficha}
          userName="Gestao"
          onClose={() => setFicha(null)}
          onSaved={() => setFicha(null)}
        />
      )}
    </div>
  );
}
