import { usuarioRepository } from "../../modulos/usuario/usuario.repository.js";
import { auditoriaRepository } from "../auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../auditoria/entidades-auditadas.js";
import type { Ator } from "../entidades/ator.js";
import type { EstadoRegistro } from "../entidades/estados.js";
import { NaoEncontradoError, SemPermissaoError, TransicaoInvalidaError, ValidacaoError } from "../errors/errors.js";
import { temPapel } from "../permissoes/pode-executar.js";
import { prisma } from "../prisma/cliente.js";
import { LIMITE_PADRAO_PAGINACAO, type PaginacaoCursorInput, paginar } from "../registro/paginacao-cursor.js";
import { portoesPorTipo } from "../registro/portoes.js";
import { registroRepository } from "../registro/registro.repository.js";
import { atribuicaoRepository } from "./atribuicao.repository.js";

// Atribuições só mudam com o item em rascunho ou aberto (B17, RN-47): o que já foi enviado, fechado ou cancelado
// fica com quem estava nele. A única exceção, a troca de aprovador em aprovação, é conferida no definirAprovador
const ESTADOS_DE_ATRIBUICAO: EstadoRegistro[] = ["RASCUNHO", "ABERTO"];

function conferirEstadoDasAtribuicoes(estado: EstadoRegistro) {
    if (!ESTADOS_DE_ATRIBUICAO.includes(estado)) {
        throw new TransicaoInvalidaError("As atribuições só mudam com o item em rascunho ou aberto.");
    }
}

export const atribuicaoService = {
    async listarDoRegistro(registroId: string, ator: Ator, paginacao: PaginacaoCursorInput) {
        const registro = await registroRepository.buscarPorId(prisma, registroId);

        if (registro === null) {
            throw new NaoEncontradoError("Item não encontrado.");
        }

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const limit = paginacao.limit ?? LIMITE_PADRAO_PAGINACAO;
        const pessoas = await atribuicaoRepository.listarPessoasDoRegistro(prisma, registroId, paginacao.cursor, limit);

        return paginar(
            pessoas.map(({ id, nome, desativadoEm, atribuicoesRecebidas }) => ({
                id,
                nome,
                ativo: desativadoEm === null,
                funcoes: atribuicoesRecebidas,
            })),
            limit,
        );
    },

    async adicionarColaboradores(registroId: string, colaboradoresId: string[], ator: Ator) {
        return prisma.$transaction(async (tx) => {
            // Trava o item antes de ler as atribuições dele (B34, B36)
            await registroRepository.travar(tx, registroId);
            const registro = await registroRepository.buscarPorId(tx, registroId);

            if (registro === null) {
                throw new NaoEncontradoError("Item não encontrado.");
            }

            conferirEstadoDasAtribuicoes(registro.estado);

            const papel = temPapel(ator, "GERENCIAR_COLABORADORES");

            if (!papel) {
                throw new SemPermissaoError("Você não tem permissões suficientes para incluir colaboradores.");
            }

            const colaboradoresIdUnicos = [...new Set(colaboradoresId)];
            // Trava as pessoas escolhidas antes de conferi-las: um revogar ou inativar no meio espera (B33)
            await usuarioRepository.travarParaEscolha(tx, colaboradoresIdUnicos);

            // Confere todos antes de inserir qualquer um: sem isso, a chave estrangeira do banco dava 500 (B16). Inativo
            // também não entra: não entra no sistema para trabalhar no item (B28)
            const aprovadorAtual = await atribuicaoRepository.buscarAprovador(tx, registroId);
            for (const colaboradorId of colaboradoresIdUnicos) {
                const colaborador = await usuarioRepository.buscarPorId(tx, colaboradorId);
                if (colaborador === null) {
                    throw new NaoEncontradoError("Um dos usuários a ser atribuído não foi encontrado.");
                }
                if (colaborador.desativadoEm !== null) {
                    throw new TransicaoInvalidaError("Uma das pessoas a ser atribuída está inativa: escolha outra.");
                }
                // Quem aprova o item não trabalha nele (Q22); lido depois da trava do item, que o definirAprovador também
                // pega: uma troca de aprovador no meio espera
                if (colaborador.id === aprovadorAtual?.usuarioId) {
                    throw new TransicaoInvalidaError(
                        `${colaborador.nome} aprova este item: para incluir como responsável, defina outra pessoa como aprovadora antes.`,
                    );
                }
            }

            const colaboradoresExistentes = [];
            const colaboradoresNovos = [];

            for (const colaboradorId of colaboradoresIdUnicos) {
                const colaboradorEsta = await atribuicaoRepository.ehColaborador(tx, registroId, colaboradorId);
                if (colaboradorEsta) {
                    colaboradoresExistentes.push(colaboradorId);
                } else {
                    colaboradoresNovos.push(colaboradorId);
                }
            }

            const colaboradoresAdicionados = [];
            for (const colaboradorId of colaboradoresNovos) {
                colaboradoresAdicionados.push(
                    await atribuicaoRepository.inserirAtribuicao(tx, registroId, colaboradorId, ator.id, "COLABORADOR"),
                );
            }

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada[registro.tipo],
                entidadeId: registro.id,
                acao: "ADICIONAR_COLABORADORES",
                usuarioId: ator.id,
                antes: undefined,
                depois: colaboradoresAdicionados,
            });

            return { adicionados: colaboradoresAdicionados, jaEramColaboradores: colaboradoresExistentes };
        });
    },

    async removerColaboradores(registroId: string, colaboradoresId: string[], ator: Ator) {
        return prisma.$transaction(async (tx) => {
            // Trava o item antes de contar os colaboradores: uma remoção no meio espera e conta de novo (RN-12, B34)
            await registroRepository.travar(tx, registroId);
            const registro = await registroRepository.buscarPorId(tx, registroId);

            if (registro === null) {
                throw new NaoEncontradoError("Item não encontrado.");
            }

            conferirEstadoDasAtribuicoes(registro.estado);

            const papel = temPapel(ator, "GERENCIAR_COLABORADORES");

            if (!papel) {
                throw new SemPermissaoError("Você não tem permissões suficientes para remover colaboradores.");
            }

            const colaboradoresIdUnicos = [...new Set(colaboradoresId)];
            const colaboradoresRemoviveis = [];
            const naoSaoColaboradores = [];

            for (const colaboradorId of colaboradoresIdUnicos) {
                const colaboradorEsta = await atribuicaoRepository.ehColaborador(tx, registroId, colaboradorId);
                if (colaboradorEsta) {
                    colaboradoresRemoviveis.push(colaboradorId);
                } else {
                    naoSaoColaboradores.push(colaboradorId);
                }
            }

            const contagemColaboradores = await atribuicaoRepository.contarColaboradores(tx, registroId);

            if (contagemColaboradores - colaboradoresRemoviveis.length <= 0) {
                throw new TransicaoInvalidaError("A atribuição dos colaboradores não pode estar vazia!");
            }

            const colaboradoresRemovidos = [];
            for (const colaboradorId of colaboradoresRemoviveis) {
                colaboradoresRemovidos.push(
                    await atribuicaoRepository.removerAtribuicao(tx, registroId, colaboradorId, "COLABORADOR"),
                );
            }

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada[registro.tipo],
                entidadeId: registro.id,
                acao: "REMOVER_COLABORADORES",
                usuarioId: ator.id,
                antes: colaboradoresRemovidos,
                depois: undefined,
            });

            return { removidos: colaboradoresRemovidos, naoEramColaboradores: naoSaoColaboradores };
        });
    },

    async definirAprovador(registroId: string, aprovadorId: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            // A permissão vem antes de qualquer busca: quem não pode definir aprovador não aprende nada com a resposta, nem se
            // o item ou o usuário escolhido existem, nem se ele é aprovador (auditoria L5)
            const semPermissao = new SemPermissaoError(
                "Você não tem permissões suficientes para gerenciar aprovadores.",
            );
            const porPapel = temPapel(ator, "DEFINIR_APROVADOR");

            if (!porPapel && !temPapel(ator, "DEFINIR_APROVADOR_COMO_COLABORADOR")) {
                throw semPermissao;
            }

            // Trava o item antes de ler o aprovador atual: uma troca no meio espera e troca de novo (B36). A colaboração
            // (Q23) também é conferida depois da trava: uma remoção no meio espera (A7)
            await registroRepository.travar(tx, registroId);

            if (!porPapel && !(await atribuicaoRepository.ehColaborador(tx, registroId, ator.id))) {
                throw semPermissao;
            }

            const registro = await registroRepository.buscarPorId(tx, registroId);

            if (registro === null) {
                throw new NaoEncontradoError("Item não encontrado.");
            }

            // O item que não passa por aprovação (a Verificação; a Classificação, Q22) não tem aprovador
            if (portoesPorTipo[registro.tipo].length === 0) {
                throw new TransicaoInvalidaError("Este item não passa por aprovação: não tem aprovador.");
            }

            // Em aprovação, só o GERENTE troca (férias, saída da empresa): a troca fica na auditoria como as outras
            if (registro.estado === "EM_APROVACAO") {
                if (!temPapel(ator, "TROCAR_APROVADOR_EM_APROVACAO")) {
                    throw new SemPermissaoError("Com o item em aprovação, só o gerente troca o aprovador.");
                }
            } else {
                conferirEstadoDasAtribuicoes(registro.estado);
            }

            // Trava a pessoa escolhida antes de conferi-la: um revogar ou inativar no meio espera (B33)
            await usuarioRepository.travarParaEscolha(tx, [aprovadorId]);
            const dadosAprovador = await usuarioRepository.buscarPorId(tx, aprovadorId);

            if (dadosAprovador === null) {
                throw new NaoEncontradoError("O usuário a ser atribuido não foi encontrado");
            }

            // Inativar não tira os papéis: sem esta recusa, a trava da RN-43 se contornava em dois passos, e o item
            // ficava com um aprovador que não entra no sistema (B28)
            if (dadosAprovador.desativadoEm !== null) {
                throw new TransicaoInvalidaError("Esta pessoa está inativa: escolha outra.");
            }

            const temPapelAprovador = dadosAprovador.papeisRecebidos.some(
                (usuarioPapel) => usuarioPapel.papel === "APROVADOR",
            );

            if (!temPapelAprovador) {
                throw new ValidacaoError('Este usuário não pode ser atribuído pois não tem o papel "APROVADOR".');
            }

            // Quem criou o item nunca o aprova, nem saindo dos responsáveis (RN-27, Matthew, 2026-12-05)
            if (registro.criadoPorId === aprovadorId) {
                throw new TransicaoInvalidaError(
                    `${dadosAprovador.nome} criou este item e não pode aprová-lo: escolha outra pessoa.`,
                );
            }

            // Quem trabalha no item não o aprova, nem em férias (Q22): sai dos responsáveis antes
            if (await atribuicaoRepository.ehColaborador(tx, registroId, aprovadorId)) {
                throw new TransicaoInvalidaError(
                    `${dadosAprovador.nome} é responsável por este item. Para aprovar, precisa sair dos responsáveis antes (se não houver outro responsável, inclua alguém primeiro).`,
                );
            }

            const aprovadorAtual = await atribuicaoRepository.buscarAprovador(tx, registroId);
            const aprovadorAntigo =
                aprovadorAtual === null
                    ? undefined
                    : await atribuicaoRepository.removerAtribuicao(
                          tx,
                          registroId,
                          aprovadorAtual.usuarioId,
                          "APROVADOR",
                      );

            const novoAprovador = await atribuicaoRepository.inserirAtribuicao(
                tx,
                registroId,
                aprovadorId,
                ator.id,
                "APROVADOR",
            );

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada[registro.tipo],
                entidadeId: registro.id,
                acao: "DEFINIR_APROVADOR",
                usuarioId: ator.id,
                antes: aprovadorAntigo,
                depois: novoAprovador,
            });

            return novoAprovador;
        });
    },
};
