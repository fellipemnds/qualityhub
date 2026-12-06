-- CreateEnum
CREATE TYPE "RespostaApelido" AS ENUM ('APROVADO', 'RECUSADO');

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "apelido" TEXT,
ADD COLUMN     "apelidoPedido" TEXT,
ADD COLUMN     "apelidoResposta" "RespostaApelido",
ADD COLUMN     "apelidoRespostaVistaEm" TIMESTAMP(3),
ADD COLUMN     "foto" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_foto_key" ON "Usuario"("foto");

