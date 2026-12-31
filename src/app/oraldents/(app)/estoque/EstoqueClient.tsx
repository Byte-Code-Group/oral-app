"use client";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import SecaoEstoqueModal from "@/components/SecaoEstoqueModal";
import { Products, Suppliers, ScheduledAdjustments, XmlEntry, StockPriceGroup } from "@/components/config-estoque/Estoque";

const BLOCKS = ["Cadastro Fornecedor", "Controle Estoque", "Cadastro Produto", "Ajustes Programados", "Entrada X M L", "Grupo Taxas"];

/** Cada bloco do Estoque com função própria: produto com seção/mínimo,
 *  controle contando a seção de verdade, ajuste programado que só aplica
 *  ao confirmar, entrada que lê o XML e taxa que aplica o preço. */
export default function EstoqueClient({ units }: { units: { id: string; name: string }[] }) {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  return (
    <div>
      <SectionHeader title="Estoque" icon={<ModuleIcon slug="estoque" size={20} />} />
      {active === "Controle Estoque" ? (
        <SecaoEstoqueModal units={units} onClose={() => setActive(null)} />
      ) : active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {active === "Cadastro Fornecedor" && <Suppliers />}
          {active === "Cadastro Produto" && <Products />}
          {active === "Ajustes Programados" && <ScheduledAdjustments />}
          {active === "Entrada X M L" && <XmlEntry />}
          {active === "Grupo Taxas" && <StockPriceGroup />}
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
