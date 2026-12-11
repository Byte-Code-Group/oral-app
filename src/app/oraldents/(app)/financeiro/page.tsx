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
import CrudTable from "@/components/CrudTable";

const TX_COLS = [{ key: "description", label: "Descrição" }, { key: "amount", label: "Valor" }, { key: "status", label: "Status" }, { key: "payerPayee", label: "Cliente/Fornecedor" }];
const TX_FIELDS = [{ key: "description", label: "Descrição" }, { key: "kind", label: "Tipo" }, { key: "amount", label: "Valor", type: "number" }, { key: "payerPayee", label: "Cliente/Fornecedor" }, { key: "status", label: "Status" }];
const INST_COLS = [{ key: "description", label: "Descrição" }, { key: "totalValue", label: "Valor Total" }, { key: "remainingValue", label: "Valor Restante" }, { key: "status", label: "Status" }];
const INST_FIELDS = [{ key: "description", label: "Descrição" }, { key: "totalValue", label: "Valor Total", type: "number" }, { key: "remainingValue", label: "Valor Restante", type: "number" }, { key: "clientName", label: "Cliente" }, { key: "supplierName", label: "Fornecedor" }, { key: "kind", label: "Tipo (Receber/Pagar)" }, { key: "status", label: "Status" }];
const ACC_COLS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }];
const ACC_FIELDS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "description", label: "Descrição" }];

const MODEL_BY_BLOCK: Record<string, { model: string; cols: typeof TX_COLS; fields: typeof TX_FIELDS; label: string }> = {
  "Conta Corrente Clinica": { model: "financialAccounts", cols: ACC_COLS, fields: ACC_FIELDS, label: "Nova Conta" },
  "Conta Corrente Crédito Cliente": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Parcela" },
  "Conta Corrente Cliente": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Parcela" },
  "Conta Corrente Prestador": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Parcela" },
  "Pagamento Premiação": { model: "financialTransactions", cols: TX_COLS, fields: TX_FIELDS, label: "Novo Lançamento" },
  "Cobranças Recorrência": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Cobrança" },
  "Vendas Pag Todos": { model: "financialTransactions", cols: TX_COLS, fields: TX_FIELDS, label: "Novo Lançamento" },
  "Cartão Fidelidade": { model: "financialTransactions", cols: TX_COLS, fields: TX_FIELDS, label: "Novo Lançamento" },
  "Cobranças": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Cobrança" },
  "Mensalidade Contrato Oralvidas": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Parcela" },
  "Cobranças Dentalvidas": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Cobrança" },
  "Cobranças Dentalvidas Pacientes Não Cobrados": { model: "installments", cols: INST_COLS, fields: INST_FIELDS, label: "Nova Cobrança" },
  "Recebimento Mensalidade Dentalvidas": { model: "financialTransactions", cols: TX_COLS, fields: TX_FIELDS, label: "Novo Recebimento" },
};

function FinanceiroPage() {
  const [active, setActive] = usePageParam("sub", FINANCEIRO_BLOCKS);
  const router = useRouter();
  const cfg = active ? MODEL_BY_BLOCK[active] : undefined;

  // "Boletos" e "Dashboard Financeiro" vivem na página de dashboard.
  useEffect(() => {
    if (active === "Dashboard Financeiro" || active === "Boletos") router.push("/oraldents/financeiro/dashboard");
  }, [active, router]);

  function select(name: string) {
    if (name === "Dashboard Financeiro" || name === "Boletos") router.push("/oraldents/financeiro/dashboard");
    else setActive(name);
  }

  return (
    <div>
      <SectionHeader title="Financeiro" icon={<ModuleIcon slug="financeiro" size={20} />} />
      {active && cfg ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable model={cfg.model} columns={cfg.cols} createLabel={cfg.label} fields={cfg.fields} />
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
