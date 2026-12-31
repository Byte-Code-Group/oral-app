-- Nota fiscal oficial (provedor fiscal via API, Focus NFe) e WhatsApp
-- oficial (Cloud API da Meta). Segredos fora do banco: token do provedor
-- e token do WhatsApp só em variável de ambiente do servidor; certificado
-- A1 cadastrado no painel do provedor (aqui só a validade informada).
ALTER TABLE "Invoice" ADD COLUMN "chave" TEXT, ADD COLUMN "protocolo" TEXT, ADD COLUMN "statusFiscal" TEXT NOT NULL DEFAULT 'NaoEmitida', ADD COLUMN "pdfUrl" TEXT, ADD COLUMN "xmlUrl" TEXT, ADD COLUMN "providerRef" TEXT, ADD COLUMN "erroFiscal" TEXT, ADD COLUMN "ambiente" TEXT;
CREATE INDEX "Invoice_providerRef_idx" ON "Invoice"("providerRef");
ALTER TABLE "MessageDispatch" ADD COLUMN "providerMessageId" TEXT, ADD COLUMN "erroEnvio" TEXT;
CREATE INDEX "MessageDispatch_providerMessageId_idx" ON "MessageDispatch"("providerMessageId");
CREATE TABLE "FiscalConfig" (
  "id" TEXT NOT NULL,
  "unitId" TEXT NOT NULL,
  "cnpj" TEXT,
  "razaoSocial" TEXT,
  "inscricaoMunicipal" TEXT,
  "inscricaoEstadual" TEXT,
  "regime" TEXT NOT NULL DEFAULT 'simples_nacional',
  "municipio" TEXT,
  "codigoMunicipioIbge" TEXT,
  "uf" TEXT,
  "codigoServico" TEXT NOT NULL DEFAULT '04.12.01',
  "aliquotaIss" DECIMAL(65,30),
  "ambiente" TEXT NOT NULL DEFAULT 'homologacao',
  "provedor" TEXT NOT NULL DEFAULT 'focus',
  "certificadoValidade" TIMESTAMP(3),
  "cfopPadrao" TEXT NOT NULL DEFAULT '5102',
  "ncmPadrao" TEXT,
  "ativo" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FiscalConfig_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FiscalConfig_unitId_key" ON "FiscalConfig"("unitId");
ALTER TABLE "FiscalConfig" ADD CONSTRAINT "FiscalConfig_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "WhatsAppConfig" (
  "id" TEXT NOT NULL,
  "unitId" TEXT NOT NULL,
  "phoneNumberId" TEXT,
  "wabaId" TEXT,
  "displayNumber" TEXT,
  "templatePadrao" TEXT,
  "templateIdioma" TEXT NOT NULL DEFAULT 'pt_BR',
  "categoria" TEXT NOT NULL DEFAULT 'marketing',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WhatsAppConfig_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WhatsAppConfig_unitId_key" ON "WhatsAppConfig"("unitId");
ALTER TABLE "WhatsAppConfig" ADD CONSTRAINT "WhatsAppConfig_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
