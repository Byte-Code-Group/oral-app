-- Separação dos blocos restantes que compartilham a mesma tabela:
-- coluna anulável marcando o bloco de origem. Registros existentes ficam
-- com NULL e continuam visíveis no bloco principal de cada tabela.
ALTER TABLE "PriceTable" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "Package" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "Evaluation" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "Agreement" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "StockMovement" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "DocumentTemplate" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "DigitalSignature" ADD COLUMN "sourceBlock" TEXT;
ALTER TABLE "MessageTemplate" ADD COLUMN "sourceBlock" TEXT;

CREATE INDEX "PriceTable_sourceBlock_idx" ON "PriceTable"("sourceBlock");
CREATE INDEX "Package_sourceBlock_idx" ON "Package"("sourceBlock");
CREATE INDEX "Evaluation_sourceBlock_idx" ON "Evaluation"("sourceBlock");
CREATE INDEX "Agreement_sourceBlock_idx" ON "Agreement"("sourceBlock");
CREATE INDEX "StockMovement_unitId_sourceBlock_idx" ON "StockMovement"("unitId", "sourceBlock");
CREATE INDEX "DocumentTemplate_sourceBlock_idx" ON "DocumentTemplate"("sourceBlock");
CREATE INDEX "DigitalSignature_sourceBlock_idx" ON "DigitalSignature"("sourceBlock");
CREATE INDEX "MessageTemplate_sourceBlock_idx" ON "MessageTemplate"("sourceBlock");
