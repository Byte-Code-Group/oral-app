
import ModulePageClient from "@/components/ModulePageClient";
import { FINANCEIRO_BLOCKS } from "@/lib/modules";
export const dynamic = "force-dynamic";
const TX = [{ key: "description", label: "Descrição" }, { key: "amount", label: "Valor" }, { key: "status", label: "Status" }, { key: "payerPayee", label: "Cliente/Fornecedor" }];
const TXF = [{ key: "description", label: "Descrição" }, { key: "kind", label: "Tipo" }, { key: "amount", label: "Valor", type: "number" }, { key: "payerPayee", label: "Cliente/Fornecedor" }, { key: "status", label: "Status" }];
const INST = [{ key: "description", label: "Descrição" }, { key: "totalValue", label: "Valor Total" }, { key: "remainingValue", label: "Valor Restante" }, { key: "status", label: "Status" }];
const INSTF = [{ key: "description", label: "Descrição" }, { key: "totalValue", label: "Valor Total", type: "number" }, { key: "remainingValue", label: "Valor Restante", type: "number" }, { key: "clientName", label: "Cliente" }, { key: "supplierName", label: "Fornecedor" }, { key: "kind", label: "Tipo (Receber/Pagar)" }, { key: "status", label: "Status" }];
const CONFIGS = [
  { block: "Dashboard Financeiro", model: "financialTransactions", columns: TX, createLabel: "Novo Lançamento", fields: TXF, note: "Veja o dashboard completo em /oraldents/financeiro/dashboard — Recebimentos, Despesas e Saldo em Caixa calculados das transações." },
  { block: "Transações", model: "financialTransactions", columns: TX, createLabel: "Novo Lançamento", fields: TXF },
  { block: "Faturar Atendimento", model: "financialTransactions", columns: TX, createLabel: "Faturar", fields: TXF },
  { block: "Prestação de Contas", model: "financialTransactions", columns: TX, createLabel: "Novo Lançamento", fields: TXF },
  { block: "Saldo por Cliente", model: "installments", columns: INST, createLabel: "Nova Parcela", fields: INSTF },
  { block: "Lançamento de Contas", model: "financialTransactions", columns: TX, createLabel: "Novo Lançamento", fields: TXF },
  { block: "Contas a Pagar", model: "installments", columns: INST, createLabel: "Nova Conta a Pagar", fields: INSTF },
  { block: "Contas a Receber", model: "installments", columns: INST, createLabel: "Nova Conta a Receber", fields: INSTF },
  { block: "Recebimento de Assinatura", model: "financialTransactions", columns: TX, createLabel: "Novo Recebimento", fields: TXF },
  { block: "Cadastro de Contas", model: "financialAccounts", columns: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }], createLabel: "Nova Conta", fields: [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "description", label: "Descrição" }] },
  { block: "Cadastro de Despesas", model: "financialTransactions", columns: TX, createLabel: "Nova Despesa", fields: TXF },
  { block: "Cadastro de Receitas", model: "financialTransactions", columns: TX, createLabel: "Nova Receita", fields: TXF },
  { block: "Saldo de Cartão", model: "financialTransactions", columns: TX, createLabel: "Novo Lançamento", fields: TXF },
  { block: "Parcelamento de Parcelas", model: "installments", columns: INST, createLabel: "Novo Parcelamento", fields: INSTF },
  { block: "Parcelas a Vencer", model: "installments", columns: INST, createLabel: "Nova Parcela", fields: INSTF },
] as never;
export default function Page() { return <ModulePageClient title="Financeiro" blocks={FINANCEIRO_BLOCKS} configs={CONFIGS} intro="Prestação de contas, balanços, débitos, créditos..." />; }
