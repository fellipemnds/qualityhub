-- CreateTable
CREATE TABLE "Anexo" (
    "id" TEXT NOT NULL,
    "registroId" TEXT NOT NULL,
    "nomeOriginal" TEXT NOT NULL,
    "tipoMime" TEXT NOT NULL,
    "tamanhoBytes" INTEGER NOT NULL,
    "chave" TEXT NOT NULL,
    "enviadoPorId" TEXT NOT NULL,
    "enviadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Anexo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Anexo_chave_key" ON "Anexo"("chave");

-- CreateIndex
CREATE INDEX "Anexo_registroId_idx" ON "Anexo"("registroId");

-- AddForeignKey
ALTER TABLE "Anexo" ADD CONSTRAINT "Anexo_registroId_fkey" FOREIGN KEY ("registroId") REFERENCES "Registro"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Anexo" ADD CONSTRAINT "Anexo_enviadoPorId_fkey" FOREIGN KEY ("enviadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
