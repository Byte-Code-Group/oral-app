"use client";
import { Suspense } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import { CONVENIO_BLOCKS } from "@/lib/modules";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import {
  ConveniosPlanos, ConveniosReceber, ContratosOralvidas, IndicadoresDentalvidas,
  MensalidadesDentalvidas, ProspeccaoDentalvidas, RelatorioDentalvidas,
  TratamentosDentalvidas,
} from "@/components/convenio-financeiro/convenio";

/** Cada bloco do Convênio é uma tela operacional própria, calculada dos
 *  dados reais — relatório não é mais CRUD vazio de convênio. */
function BlocoConvenio({ active }: { active: string }) {
  switch (active) {
    case "Convênios Receber": return <ConveniosReceber />;
    case "Convênios Planos": return <ConveniosPlanos />;
    case "Contrato Oralvidas": return <ContratosOralvidas venda={false} />;
    case "Venda Contrato Oralvidas": return <ContratosOralvidas venda />;
    case "Mensalidades Dentalvidas": return <MensalidadesDentalvidas />;
    case "Tratamentos Dentalvidas": return <TratamentosDentalvidas orto={false} />;
    case "Tratamentos Orto Dentalvidas": return <TratamentosDentalvidas orto />;
    case "Relatório Recebimentos Dentalvidas": return <RelatorioDentalvidas kind="recebimentos" />;
    case "Relatório Pagamentos Dentalvidas": return <RelatorioDentalvidas kind="pagamentos" />;
    case "Relatório Geral Dentalvidas": return <RelatorioDentalvidas kind="geral" />;
    case "Relatório Recebimento Mensalidades Dentalvidas Clinica":
      return <RelatorioDentalvidas kind="mensalidades-clinica" />;
    case "Prospecção Dentalvidas": return <ProspeccaoDentalvidas />;
    case "Relatório Limpeza Bonificada Dentalvidas": return <RelatorioDentalvidas kind="limpeza" />;
    case "Indicadores Plano Dentalvidas": return <IndicadoresDentalvidas />;
    default: return null;
  }
}

function ConvenioPage() {
  const [active, setActive] = usePageParam("sub", CONVENIO_BLOCKS);
  return (
    <div>
      <SectionHeader title="Convênio" icon={<ModuleIcon slug="convenio" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <BlocoConvenio key={active} active={active} />
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={CONVENIO_BLOCKS} onSelect={setActive} />
          <VoltarButton />
        </>
      )}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function ConvenioPageWrapper() {
  return (
    <Suspense>
      <ConvenioPage />
    </Suspense>
  );
}
