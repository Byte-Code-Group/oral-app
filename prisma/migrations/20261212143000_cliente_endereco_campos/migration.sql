-- Endereço do cliente em campos separados (CEP, UF, bairro, número e
-- complemento). Antes o formulário fundia "Rua, Número - Bairro" na coluna
-- address e descartava CEP/UF/complemento; ao reeditar, bairro e número
-- voltavam em branco e o sufixo era anexado de novo, duplicando o endereço
-- a cada edição. Colunas anuláveis (aditivas): registros antigos ficam com
-- NULL e o formulário separa o address legado ao abrir a edição.
ALTER TABLE "Client" ADD COLUMN "cep" TEXT;
ALTER TABLE "Client" ADD COLUMN "uf" TEXT;
ALTER TABLE "Client" ADD COLUMN "district" TEXT;
ALTER TABLE "Client" ADD COLUMN "number" TEXT;
ALTER TABLE "Client" ADD COLUMN "complement" TEXT;
