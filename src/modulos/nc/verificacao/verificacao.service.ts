import { atribuicaoRepository } from "../../../compartilhado/atribuicao/atribuicao.repository.js";
import { herdarAprovadorDaNC, herdarAprovadorDe } from "../../../compartilhado/atribuicao/herdar-aprovador.js";
import { auditoriaRepository } from "../../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../../compartilhado/auditoria/entidades-auditadas.js";
import type { Ator } from "../../../compartilhado/entidades/ator.js";
import { NaoEncontradoError, SemPermissaoError, TransicaoInvalidaError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { buscarRegistroDoTipoOuFalhar } from "../../../compartilhado/registro/buscar-registro-do-tipo.js";
import { cicloVidaService } from "../../../compartilhado/registro/ciclo-vida.service.js";
import { ESTADOS_EDITAVEIS } from "../../../compartilhado/registro/estados-editaveis.js";
import { LIMITE_PADRAO_PAGINACAO, paginar } from "../../../compartilhado/registro/paginacao-cursor.js";
import { registroRepository } from "../../../compartilhado/registro/registro.repository.js";
import { acaoCorretivaRepository } from "../acao-corretiva/acao-corretiva.repository.js";
import { verificacaoRepository } from "./verificacao.repository.js";
import type { VerificacaoFiltrosListagemInput } from "./verificacao.schema.js";
import { type VerificacaoRascunhoInput, verificacaoConclusaoSchema } from "./verificacao.schema.js";

export const verificacaoService = {
    async atualizarVerificacao(registroId: string, ator: Ator, dados: VerificacaoRascunhoInput) {
        return prisma.$transaction(async (tx) => {
            const registro = await buscarRegistroDoTipoOuFalhar(tx, registroId, "VERIFICACAO");
            if (!ESTADOS_EDITAVEIS.includes(registro.estado)) {
                throw new TransicaoInvalidaError("Este item não pode mais ser editado neste estado.");
            }

            const papel = temPapel(ator, "CONCLUIR_VERIFICACAO");
            const atribuicao = await atribuicaoRepository.ehColaborador(tx, registroId, ator.id);
            if (!papel || !atribuicao) {
                throw new SemPermissaoError("Você não tem permissões suficientes para atualizar este item.");
            }

            const antes = await verificacaoRepository.buscarPorId(tx, registroId);
            const atualizada = await verificacaoRepository.atualizar(tx, registroId, dados);
            // A edição também é gravação no Registro: o atualizadoEm muda (B24), e a trava do B19 recusa editar um item
            // que mudou de estado no meio
            const registroTocado = await registroRepository.atualizar(tx, registroId, registro.estado, {});

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada[registro.tipo],
                entidadeId: registro.id,
                acao: "EDITAR",
                usuarioId: ator.id,
                antes,
                depois: atualizada,
            });

            return { ...registroTocado, ...atualizada };
        });
    },

    // Sem portao (VERIFICACAO: [] no catalogo) — conclui direto, exige
    // colaborador com papel APROVADOR (analogo a RN-20, o Effectiveness
    // Check do ETQ Reliance exigia QA).
    //
    // Depois de concluir, o resultado decide o que acontece a seguir:
    // - EFICAZ: nada mais acontece.
    // - PARCIALMENTE_EFICAZ: a causa raiz estava certa, mas a acao tomada
    //   nao foi suficiente. A acao nova NAO nasce aqui: um responsavel da
    //   anterior (ou o gerente) olha o que aconteceu e a cria pelo
    //   criarAcaoSeguinte (docs/specs/acao-seguinte.md, Matthew, 2026-12-05).
    // - NAO_EFICAZ: a causa raiz identificada estava errada — reabre a
    //   Investigacao e a NC correspondente, so as que estiverem FECHADAS
    //   (B4), com o mesmo motivo automatico citando o codigo da
    //   Verificacao. Uma nova Investigacao teria que ser criada depois,
    //   manualmente, pelo colaborador — isso nao acontece aqui.
    async concluirVerificacao(registroId: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            const verificacao = await verificacaoRepository.buscarPorId(tx, registroId);
            if (verificacao === null) throw new NaoEncontradoError("Item não encontrado.");

            const registroConcluido = await cicloVidaService.concluir(tx, registroId, "VERIFICACAO", ator, () =>
                verificacaoConclusaoSchema.parse(verificacao),
            );

            const acaoCorretiva = await acaoCorretivaRepository.buscarPorId(tx, verificacao.acaoCorretivaId);
            if (acaoCorretiva === null) {
                throw new NaoEncontradoError("Ação Corretiva relacionada não foi encontrada.");
            }

            if (verificacao.resultado === "NAO_EFICAZ") {
                const motivoAutomatico = `Verificação ${registroConcluido.codigo} foi concluída com resultado Não Eficaz.`;

                // Reabre só o que estiver fechado; aberto, em aprovação ou cancelado fica como está (B4, PRD Q2)
                const reabriveis = [
                    { id: acaoCorretiva.investigacaoId, tipo: "INVESTIGACAO" },
                    { id: acaoCorretiva.naoConformidadeId, tipo: "NAO_CONFORMIDADE" },
                ] as const;

                for (const { id, tipo } of reabriveis) {
                    const registro = await registroRepository.buscarPorId(tx, id);
                    if (registro?.estado === "FECHADO") {
                        await cicloVidaService.reabrir(tx, id, tipo, ator, motivoAutomatico);
                    }
                }
            }

            return { ...registroConcluido, ...verificacao };
        });
    },

    // A ação seguinte do PARCIALMENTE_EFICAZ (docs/specs/acao-seguinte.md): criada por um responsável ativo da ação
    // anterior ou pelo gerente, que olhou o que aconteceu. Nasce em rascunho, ligada à mesma investigação (a exceção da
    // RN-49: ela pode estar fechada), com todos os responsáveis ativos da anterior (B6, B28) e o aprovador dela
    async criarAcaoSeguinte(verificacaoId: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            await buscarRegistroDoTipoOuFalhar(tx, verificacaoId, "VERIFICACAO");
            // Dois cliques ao mesmo tempo: o segundo espera a trava e lê a ação do primeiro (o índice único é a última
            // linha de defesa). Por isso o estado e a verificação são lidos depois da trava
            const estado = await registroRepository.travar(tx, verificacaoId);
            const verificacao = await verificacaoRepository.buscarPorId(tx, verificacaoId);
            if (estado !== "FECHADO" || verificacao?.resultado !== "PARCIALMENTE_EFICAZ") {
                throw new TransicaoInvalidaError(
                    "Só a verificação concluída como parcialmente eficaz tem ação seguinte.",
                );
            }
            if (verificacao.acaoSeguinteId !== null) {
                throw new TransicaoInvalidaError(
                    "Esta verificação já tem a ação seguinte: abra-a pelo link da página.",
                );
            }
            const anterior = await acaoCorretivaRepository.buscarPorId(tx, verificacao.acaoCorretivaId);
            if (anterior === null) throw new NaoEncontradoError("Ação Corretiva relacionada não foi encontrada.");
            const nc = await registroRepository.buscarPorId(tx, anterior.naoConformidadeId);
            if (nc?.estado === "CANCELADO") {
                throw new TransicaoInvalidaError("A NC foi cancelada: ela não recebe a ação seguinte.");
            }

            const responsaveis = await atribuicaoRepository.listarColaboradoresAtivos(tx, anterior.id);
            const ehResponsavel = responsaveis.some((r) => r.usuarioId === ator.id);
            if (!ator.papeis.includes("GERENTE") && !(ehResponsavel && temPapel(ator, "GERENCIAR_RASCUNHO"))) {
                throw new SemPermissaoError(
                    "Só os responsáveis pela ação anterior ou o gerente criam a ação seguinte.",
                );
            }

            const registro = await cicloVidaService.criarRascunho(tx, { tipo: "ACAO_CORRETIVA", criadoPorId: ator.id });
            const acaoCorretiva = await acaoCorretivaRepository.criar(tx, {
                id: registro.id,
                naoConformidadeId: anterior.naoConformidadeId,
                investigacaoId: anterior.investigacaoId,
                verificacaoOrigemId: verificacaoId,
            });
            for (const responsavel of responsaveis) {
                await atribuicaoRepository.inserirAtribuicao(
                    tx,
                    registro.id,
                    responsavel.usuarioId,
                    ator.id,
                    "COLABORADOR",
                );
            }
            // O aprovador da anterior (quem verificou); se ele não puder, o da NC, com as mesmas regras
            if (!(await herdarAprovadorDe(tx, anterior.id, registro.id, ator.id))) {
                await herdarAprovadorDaNC(tx, anterior.naoConformidadeId, registro.id, ator.id);
            }

            // Recém-criada, a ação não tem decisão nenhuma: o plano não foi aprovado
            return { ...registro, ...acaoCorretiva, planoAprovado: false };
        });
    },

    async cancelarVerificacao(registroId: string, ator: Ator, motivo: string) {
        return prisma.$transaction(async (tx) => {
            const registroCancelado = await cicloVidaService.cancelar(tx, registroId, "VERIFICACAO", ator, motivo);
            const verificacao = await verificacaoRepository.buscarPorId(tx, registroId);
            return { ...registroCancelado, ...verificacao };
        });
    },

    async buscarPorIdVerificacao(registroId: string, ator: Ator) {
        const registro = await buscarRegistroDoTipoOuFalhar(prisma, registroId, "VERIFICACAO");

        const papel = temPapel(ator, "VISUALIZAR");
        if (!papel) throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");

        const verificacao = await verificacaoRepository.buscarPorId(prisma, registroId);
        return { ...registro, ...verificacao };
    },

    async listarVerificacoes(ator: Ator, filtros: VerificacaoFiltrosListagemInput) {
        const papel = temPapel(ator, "VISUALIZAR");
        if (!papel) throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");

        // O limit vai sempre explícito: sem ele, o repositório traz todas
        const limit = filtros.limit ?? LIMITE_PADRAO_PAGINACAO;

        const registros = await verificacaoRepository.listar(prisma, { ...filtros, limit });
        const itens = registros.map((item) => {
            const { registro, acaoSeguinte, ...resto } = item;
            return { ...registro, ...resto, acaoSeguinteId: acaoSeguinte?.id ?? null };
        });
        return paginar(itens, limit);
    },
};
