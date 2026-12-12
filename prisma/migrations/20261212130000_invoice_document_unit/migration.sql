-- Boletos/notas (Invoice) e documentos (Document) ganham a unidade dona,
-- para uma empresa/unidade não enxergar os registros da outra.
-- Coluna anulável (aditiva); registros existentes são atribuídos à unidade
-- principal atual (OralDents - Arcos), que é de onde eles vieram. Se essa
-- unidade não existir, ficam NULL e não aparecem em nenhuma lista por
-- unidade até serem atribuídos.
ALTER TABLE "Invoice" ADD COLUMN "unitId" TEXT;
ALTER TABLE "Document" ADD COLUMN "unitId" TEXT;

UPDATE "Invoice"
SET "unitId" = (SELECT "id" FROM "Unit" WHERE "name" = 'OralDents - Arcos')
WHERE "unitId" IS NULL;

UPDATE "Document"
SET "unitId" = (SELECT "id" FROM "Unit" WHERE "name" = 'OralDents - Arcos')
WHERE "unitId" IS NULL;

CREATE INDEX "Invoice_unitId_idx" ON "Invoice"("unitId");
CREATE INDEX "Document_unitId_idx" ON "Document"("unitId");

ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_unitId_fkey"
  FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Document" ADD CONSTRAINT "Document_unitId_fkey"
  FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
