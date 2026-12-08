-- Dados reais extraídos do ERP original (somente cadastros, sem dados pessoais no seed)
-- Specialty: código e tipo de tratamento da tela de Especialidades, e flag de ativo
ALTER TABLE "Specialty" ADD COLUMN "code" INTEGER,
ADD COLUMN "treatmentType" TEXT,
ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

-- Professional: username da tela de Prestadores; CRO passa a ser opcional porque a
-- extração não trouxe CROs (a tela não tem essa coluna)
ALTER TABLE "Professional" ADD COLUMN "username" TEXT;
ALTER TABLE "Professional" ALTER COLUMN "cro" DROP NOT NULL;
CREATE UNIQUE INDEX "Professional_username_key" ON "Professional"("username");

-- Procedure: VLBASE (basePrice), bônus e flag de desabilitado da Tabela Intervenções
-- (price continua sendo o VLPROC)
ALTER TABLE "Procedure" ADD COLUMN "basePrice" DECIMAL(65,30),
ADD COLUMN "bonus" DECIMAL(65,30) NOT NULL DEFAULT 0,
ADD COLUMN "disabled" BOOLEAN NOT NULL DEFAULT false;

-- Chair: horários da tela de Cadeiras (texto, sem nome de profissional)
ALTER TABLE "Chair" ADD COLUMN "schedule" TEXT;
