"use client";
import { Suspense } from "react";
import { useEffect } from "react";
import { ModuleIcon } from "@/components/icons";
import { useRouter } from "next/navigation";
import { FINANCEIRO_BLOCKS } from "@/lib/modules";
import { usePageParam } from "@/lib/usePageParam";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import ParcelasPanel from "@/components/convenio-financeiro/parcelas";
import {
  CartaoFidelidade, CobrancasRecorrencia, ContasClinica,
  MensalidadeContratoOralvidasFin, PagamentoPremiacao,
  RecebimentoMensalidadeDentalvidasFin, VendasPagTodos,
} from "@/components/convenio-financeiro/financeiro";
import { isDentalvidas, isOverdueInstallment } from "@/components/convenio-financeiro/api";

/** Cada bloco do Financeiro é operacional: baixar, parcial, gerar
 *  parcelas, saldo calculado — nada de lista vazia com nome bonito. */
function BlocoFinanceiro({ active }: { active: string }) {
  switch (active) {
    case "Conta Corrente Clinica":
      return <ContasClinica />;
    case "Conta Corrente Crédito Cliente":
      return (
        <ParcelasPanel scope="conta-corrente-credito-cliente" party="cliente" defaultKind="Receber"
          emptyNote="Nenhum crédito de cliente lançado. Lance o crédito concedido ou gere o carnê em parcelas mensais; baixe conforme o cliente paga." />
      );
    case "Conta Corrente Cliente":
      return (
        <ParcelasPanel scope="conta-corrente-cliente" party="cliente" defaultKind="Receber"
          emptyNote="Nenhuma parcela de cliente nesta conta corrente. Lance a parcela ou gere o carnê do tratamento; baixar e pagamento parcial ficam nos botões da linha." />
      );
    case "Conta Corrente Prestador":
      return (
        <ParcelasPanel scope="conta-corrente-prestador" party="fornecedor" defaultKind="Pagar"
          emptyNote="Nenhuma parcela a pagar a prestador/fornecedor. Lance o repasse ou gere as parcelas mensais; baixe quando pagar." />
      );
    case "Pagamento Premiação":
      return <PagamentoPremiacao />;
    case "Cobranças Recorrência":
      return <CobrancasRecorrencia />;
    case "Vendas Pag Todos":
      return <VendasPagTodos />;
    case "Cartão Fidelidade":
      return <CartaoFidelidade />;
    case "Cobranças":
      return (
        <ParcelasPanel scope="cobrancas" party="ambos" defaultKind="Receber" createLabel="Nova Cobrança"
          emptyNote="Nenhuma cobrança lançada. Crie a cobrança ou gere o carnê em parcelas mensais; vencidas ficam destacadas em vermelho com os dias de atraso." />
      );
    case "Mensalidade Contrato Oralvidas":
      return <MensalidadeContratoOralvidasFin />;
    case "Cobranças Dentalvidas":
      return (
        <ParcelasPanel scope="cobrancas-dentalvidas" party="cliente" defaultKind="Receber"
          agreementName="Dentalvidas" createLabel="Nova Cobrança"
          emptyNote="Nenhuma cobrança Dentalvidas lançada. As mensalidades geradas em Convênio > Mensalidades Dentalvidas aparecem aqui também; baixe, parcele ou lance cobrança avulsa." />
      );
    case "Cobranças Dentalvidas Pacientes Não Cobrados":
      return (
        <ParcelasPanel party="cliente" defaultKind="Receber" agreementName="Dentalvidas"
          allowCreate={false} allowGenerate={false} cobrar
          filter={(i) => isOverdueInstallment(i) && i.kind !== "Pagar" &&
            (isDentalvidas(i.agreementName, i.description) || i.sourceBlock === "cobrancas-dentalvidas")}
          emptyNote="Nenhum paciente Dentalvidas vencido sem cobrança. Esta lista é um filtro real: parcelas Dentalvidas vencidas e não pagas. O botão de telefone registra a tentativa de cobrança na parcela." />
      );
    case "Recebimento Mensalidade Dentalvidas":
      return <RecebimentoMensalidadeDentalvidasFin />;
    default:
      return null;
  }
}

function FinanceiroPage() {
  const [active, setActive] = usePageParam("sub", FINANCEIRO_BLOCKS);
  const router = useRouter();

  // "Boletos" e "Dashboard Financeiro" vivem na página de dashboard,
  // cada um com a sua visão (?tipo=boletos | ?tipo=dashboard).
  useEffect(() => {
    if (active === "Dashboard Financeiro") router.push("/oraldents/financeiro/dashboard?tipo=dashboard");
    else if (active === "Boletos") router.push("/oraldents/financeiro/dashboard?tipo=boletos");
  }, [active, router]);

  function select(name: string) {
    if (name === "Dashboard Financeiro") router.push("/oraldents/financeiro/dashboard?tipo=dashboard");
    else if (name === "Boletos") router.push("/oraldents/financeiro/dashboard?tipo=boletos");
    else setActive(name);
  }

  const isDashboard = active === "Dashboard Financeiro" || active === "Boletos";
  return (
    <div>
      <SectionHeader title="Financeiro" icon={<ModuleIcon slug="financeiro" size={20} />} />
      {active && !isDashboard ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <BlocoFinanceiro key={active} active={active} />
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={FINANCEIRO_BLOCKS} onSelect={select} />
          <VoltarButton />
        </>
      )}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function FinanceiroPageWrapper() {
  return (
    <Suspense>
      <FinanceiroPage />
    </Suspense>
  );
}
