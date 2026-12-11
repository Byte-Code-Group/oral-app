"use client";
import { useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import CrudOverlay from "@/components/CrudOverlay";

const BLOCKS = ["Gestão de Documentos", "Configurações"];
const SIG_COLS = [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }];
const SIG_FIELDS = [{ key: "documentTitle", label: "Documento" }, { key: "signerName", label: "Assinante" }, { key: "status", label: "Status" }];
const TPL_COLS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }];
const TPL_FIELDS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "content", label: "Conteúdo" }];

export default function AssinaturasPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  const isTpl = active === "Configurações";
  return (
    <div>
      <SectionHeader title="Assinaturas Digitais" icon={<ModuleIcon slug="assinaturas" size={20} />} />
      <BlockHub blocks={BLOCKS} onSelect={setActive} />
      <VoltarButton />
      {active && (
        <CrudOverlay
          title={active}
          model={isTpl ? "documentTemplates" : "digitalSignatures"}
          columns={isTpl ? TPL_COLS : SIG_COLS}
          createLabel={isTpl ? "Novo Modelo" : "Novo Documento"}
          fields={isTpl ? TPL_FIELDS : SIG_FIELDS}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}
