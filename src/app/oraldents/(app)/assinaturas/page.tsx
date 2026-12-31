"use client";
import { Suspense } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import { SignatureManager, SignatureTemplates } from "@/components/config-estoque/Assinatura";

const BLOCKS = ["Gestão de Documentos", "Configurações"];

function AssinaturasPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  return (
    <div>
      <SectionHeader title="Assinaturas Digitais" icon={<ModuleIcon slug="assinaturas" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {active === "Configurações" ? (
            <SignatureTemplates />
          ) : (
            <SignatureManager
              scope="gestao-documentos"
              note="Documentos aguardando assinatura e já assinados. Assinar grava o desenho/texto, a data e o hash SHA-256 do conteúdo — imprimir mostra a assinatura e o hash. Não é certificado ICP-Brasil."
            />
          )}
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
