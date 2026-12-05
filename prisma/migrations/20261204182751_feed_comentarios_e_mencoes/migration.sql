-- CreateTable
CREATE TABLE "Comentario" (
    "id" TEXT NOT NULL,
    "naoConformidadeId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "conteudo" JSONB NOT NULL,
    "respostaAId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editadoEm" TIMESTAMP(3),

    CONSTRAINT "Comentario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MencaoUsuario" (
    "comentarioId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "vistaEm" TIMESTAMP(3),

    CONSTRAINT "MencaoUsuario_pkey" PRIMARY KEY ("comentarioId","usuarioId")
);

-- CreateTable
CREATE TABLE "MencaoRegistro" (
    "comentarioId" TEXT NOT NULL,
    "registroId" TEXT NOT NULL,

    CONSTRAINT "MencaoRegistro_pkey" PRIMARY KEY ("comentarioId","registroId")
);

-- CreateTable
CREATE TABLE "MencaoAnexo" (
    "comentarioId" TEXT NOT NULL,
    "anexoId" TEXT NOT NULL,

    CONSTRAINT "MencaoAnexo_pkey" PRIMARY KEY ("comentarioId","anexoId")
);

-- AddForeignKey
ALTER TABLE "Comentario" ADD CONSTRAINT "Comentario_naoConformidadeId_fkey" FOREIGN KEY ("naoConformidadeId") REFERENCES "NaoConformidade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comentario" ADD CONSTRAINT "Comentario_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comentario" ADD CONSTRAINT "Comentario_respostaAId_fkey" FOREIGN KEY ("respostaAId") REFERENCES "Comentario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MencaoUsuario" ADD CONSTRAINT "MencaoUsuario_comentarioId_fkey" FOREIGN KEY ("comentarioId") REFERENCES "Comentario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MencaoUsuario" ADD CONSTRAINT "MencaoUsuario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MencaoRegistro" ADD CONSTRAINT "MencaoRegistro_comentarioId_fkey" FOREIGN KEY ("comentarioId") REFERENCES "Comentario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MencaoRegistro" ADD CONSTRAINT "MencaoRegistro_registroId_fkey" FOREIGN KEY ("registroId") REFERENCES "Registro"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MencaoAnexo" ADD CONSTRAINT "MencaoAnexo_comentarioId_fkey" FOREIGN KEY ("comentarioId") REFERENCES "Comentario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MencaoAnexo" ADD CONSTRAINT "MencaoAnexo_anexoId_fkey" FOREIGN KEY ("anexoId") REFERENCES "Anexo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
