// O que pode ser gravado na trilha de auditoria (TRD §6, pendência 1 do changelog). Na tabela, a coluna continua texto,
// porque a auditoria vai servir módulos futuros; no código, só passa o que está aqui: um nome digitado errado não compila.
// Só o tipo, sem o objeto "as const" dos outros enums: nada no código lê a lista em tempo de execução. Quando algo ler
// (um filtro da auditoria, por exemplo), o objeto volta com quem o usar
export type AcaoAuditada =
    // Ciclo de vida
    | "CRIAR_RASCUNHO"
    | "EDITAR"
    | "EXCLUIR_RASCUNHO"
    | "PUBLICAR"
    | "SUBMETER"
    | "RETIRAR_DA_APROVACAO"
    | "APROVADO"
    | "REPROVADO"
    | "CANCELAR"
    | "REABRIR"
    | "FINALIZAR_EXECUCAO"
    | "GERAR_VERIFICACAO"
    // O fechamento de um item sem portão (a Verificação, a Classificação, Q22)
    | "CONCLUIR"
    // Atribuições
    | "ADICIONAR_COLABORADORES"
    | "REMOVER_COLABORADORES"
    | "DEFINIR_APROVADOR"
    // Anexos (TRD §8): na trilha do item
    | "ADICIONAR_ANEXO"
    | "REMOVER_ANEXO"
    // Comentários (C-4): só a exclusão, na trilha da NC; o texto excluído fica só aqui
    | "EXCLUIR_COMENTARIO"
    // Usuários e sessão
    | "CRIAR_USUARIO"
    | "GERAR_CONVITE"
    | "CONCEDER_PAPEL"
    | "REVOGAR_PAPEL"
    | "INATIVAR_USUARIO"
    | "REATIVAR_USUARIO"
    | "DEFINIR_SENHA"
    | "LOGIN"
    | "SAIR_DE_TODOS"
    // O apelido e a foto (M7, C-6): os da própria pessoa e as respostas do ADMIN
    | "PEDIR_APELIDO"
    | "CANCELAR_PEDIDO_APELIDO"
    | "REMOVER_APELIDO"
    | "APROVAR_APELIDO"
    | "RECUSAR_APELIDO"
    | "TROCAR_FOTO"
    | "REMOVER_FOTO"
    // Setores
    | "CRIAR_SETOR"
    | "RENOMEAR_SETOR"
    | "DESATIVAR_SETOR"
    | "REATIVAR_SETOR";
