-- Separação dos blocos que compartilham Procedure e Invoice:
-- cada bloco de Configurações/NF-e lista só os seus registros.
ALTER TABLE "Procedure" ADD COLUMN "sourceBlock" TEXT;
CREATE INDEX "Procedure_sourceBlock_idx" ON "Procedure"("sourceBlock");
ALTER TABLE "Invoice" ADD COLUMN "sourceBlock" TEXT;
CREATE INDEX "Invoice_sourceBlock_idx" ON "Invoice"("sourceBlock");
