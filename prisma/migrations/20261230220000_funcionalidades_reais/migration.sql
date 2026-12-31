-- Funcionalidades reais dos submódulos: vínculo lançamento↔conta, datas e
-- recorrência de parcelas, seção do produto, assinatura com hash, NF com
-- imposto/XML, convênio com cliente/vencimento, perguntas de avaliação,
-- itens de combo, categoria/fonte automática do BI, profissional no NPS,
-- cadeira no agendamento, conversão do lead, disparos de mensagem,
-- auditoria de ações e pontos de fidelidade.
ALTER TABLE "FinancialTransaction" ADD COLUMN "accountId" TEXT, ADD COLUMN "category" TEXT;
ALTER TABLE "Installment" ADD COLUMN "paidDate" TIMESTAMP(3), ADD COLUMN "recurrenceId" TEXT, ADD COLUMN "installmentNumber" INTEGER, ADD COLUMN "totalInstallments" INTEGER, ADD COLUMN "agreementName" TEXT, ADD COLUMN "accountId" TEXT, ADD COLUMN "notes" TEXT;
ALTER TABLE "StockProduct" ADD COLUMN "sectionId" TEXT;
ALTER TABLE "Document" ADD COLUMN "templateId" TEXT;
ALTER TABLE "DigitalSignature" ADD COLUMN "unitId" TEXT, ADD COLUMN "signatureData" TEXT, ADD COLUMN "contentHash" TEXT;
ALTER TABLE "SmsCampaign" ADD COLUMN "unitId" TEXT, ADD COLUMN "audience" TEXT, ADD COLUMN "sentAt" TIMESTAMP(3);
ALTER TABLE "Invoice" ADD COLUMN "description" TEXT, ADD COLUMN "clientDocument" TEXT, ADD COLUMN "taxRate" DECIMAL(65,30), ADD COLUMN "taxAmount" DECIMAL(65,30), ADD COLUMN "xml" TEXT;
ALTER TABLE "Agreement" ADD COLUMN "unitId" TEXT, ADD COLUMN "clientName" TEXT, ADD COLUMN "dueDate" TIMESTAMP(3), ADD COLUMN "paidDate" TIMESTAMP(3), ADD COLUMN "notes" TEXT;
ALTER TABLE "Evaluation" ADD COLUMN "questions" TEXT;
ALTER TABLE "Package" ADD COLUMN "items" TEXT;
ALTER TABLE "BiIndicator" ADD COLUMN "category" TEXT, ADD COLUMN "autoSource" TEXT;
ALTER TABLE "NpsResponse" ADD COLUMN "professionalName" TEXT;
ALTER TABLE "Appointment" ADD COLUMN "chairName" TEXT;
ALTER TABLE "Lead" ADD COLUMN "convertedClientId" TEXT, ADD COLUMN "nextActionAt" TIMESTAMP(3);
CREATE TABLE "MessageDispatch" ("id" TEXT NOT NULL, "campaignId" TEXT, "channel" TEXT NOT NULL DEFAULT 'WhatsApp', "recipientName" TEXT NOT NULL, "phone" TEXT, "message" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'Pendente', "unitId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "MessageDispatch_pkey" PRIMARY KEY ("id"));
CREATE TABLE "AuditLog" ("id" TEXT NOT NULL, "username" TEXT NOT NULL, "action" TEXT NOT NULL, "model" TEXT NOT NULL, "recordId" TEXT, "unitId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"));
CREATE TABLE "LoyaltyMovement" ("id" TEXT NOT NULL, "clientName" TEXT NOT NULL, "points" INTEGER NOT NULL, "reason" TEXT NOT NULL, "unitId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "LoyaltyMovement_pkey" PRIMARY KEY ("id"));
