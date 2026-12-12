-- Separação dos blocos do Financeiro que compartilham a mesma tabela:
-- coluna anulável marcando o bloco de origem. Registros existentes ficam
-- com NULL e continuam visíveis no bloco principal de cada tabela.
ALTER TABLE "FinancialTransaction" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "Installment" ADD COLUMN "sourceBlock" TEXT;

CREATE INDEX "FinancialTransaction_unitId_sourceBlock_idx" ON "FinancialTransaction"("unitId", "sourceBlock");
CREATE INDEX "Installment_unitId_sourceBlock_idx" ON "Installment"("unitId", "sourceBlock");
