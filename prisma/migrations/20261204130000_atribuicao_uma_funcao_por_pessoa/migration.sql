-- Q22: colaborador e aprovador excludentes por item. Antes do índice, os dados da regra antiga: quem era responsável e
-- aprovador do mesmo item (toda Verificação gerada até a Q22, por exemplo) perde a função de aprovador e fica como
-- responsável. Na produção, que entra vazia, não apaga nada; nos bancos de desenvolvimento, deixa o índice entrar
DELETE FROM "Atribuicao" AS aprovador
USING "Atribuicao" AS colaborador
WHERE aprovador."funcao" = 'APROVADOR'
  AND colaborador."funcao" = 'COLABORADOR'
  AND colaborador."registroId" = aprovador."registroId"
  AND colaborador."usuarioId" = aprovador."usuarioId";

-- CreateIndex
CREATE UNIQUE INDEX "atribuicao_uma_funcao_por_pessoa" ON "Atribuicao"("registroId", "usuarioId");
