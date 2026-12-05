-- A ação seguinte do PARCIALMENTE_EFICAZ (docs/specs/acao-seguinte.md): o vínculo com a verificação de origem,
-- único (uma ação seguinte por verificação). Só acrescenta: a coluna nasce nula nas ações que já existem
-- AlterTable
ALTER TABLE "AcaoCorretiva" ADD COLUMN     "verificacaoOrigemId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "AcaoCorretiva_verificacaoOrigemId_key" ON "AcaoCorretiva"("verificacaoOrigemId");

-- AddForeignKey
ALTER TABLE "AcaoCorretiva" ADD CONSTRAINT "AcaoCorretiva_verificacaoOrigemId_fkey" FOREIGN KEY ("verificacaoOrigemId") REFERENCES "Verificacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

