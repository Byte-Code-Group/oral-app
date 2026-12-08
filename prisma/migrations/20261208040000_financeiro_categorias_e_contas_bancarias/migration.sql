-- AlterTable
ALTER TABLE "FinancialAccount" ADD COLUMN     "accountNumber" TEXT,
ADD COLUMN     "agency" TEXT,
ADD COLUMN     "bank" TEXT;

-- CreateTable
CREATE TABLE "ExpenseCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExpenseCategory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseCategory_name_key" ON "ExpenseCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialAccount_bank_agency_accountNumber_key" ON "FinancialAccount"("bank", "agency", "accountNumber");

