import { aprovacaoRepository } from "../../../compartilhado/aprovacao/aprovacao.repository.js";
import { atribuicaoRepository } from "../../../compartilhado/atribuicao/atribuicao.repository.js";
import { auditoriaRepository } from "../../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../../compartilhado/auditoria/entidades-auditadas.js";
import { hojeEmSaoPaulo } from "../../../compartilhado/datas/hoje-em-sao-paulo.js";
import type { Ator } from "../../../compartilhado/entidades/ator.js";
import type { EstadoRegistro } from "../../../compartilhado/entidades/estados.js";
import type { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import { NaoEncontradoError, SemPermissaoError, TransicaoInvalidaError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { buscarRegistroDoTipoOuFalhar } from "../../../compartilhado/registro/buscar-registro-do-tipo.js";
import { cicloVidaService } from "../../../compartilhado/registro/ciclo-vida.service.js";
import type { DecisaoInput } from "../../../compartilhado/registro/decidir.schema.js";
import { ESTADOS_EDITAVEIS } from "../../../compartilhado/registro/estados-editaveis.js";
import {
    LIMITE_PADRAO_PAGINACAO,
    type PaginacaoCursorInput,
    paginar,
} from "../../../compartilhado/registro/paginacao-cursor.js";
import { registroRepository } from "../../../compartilhado/registro/registro.repository.js";
import { conferirSetor } from "../../setor/conferir-setor.js";
import { classificacaoRepository } from "../classificacao/classificacao.repository.js";
import { contencaoRepository } from "../contencao/contencao.repository.js";
import { investigacaoRepository } from "../investigacao/investigacao.repository.js";
import { avaliarFechamentoNC, type DadosFechamentoNC } from "./avaliar-fechamento.js";
import { EtapaNC } from "./calcular-etapa.js";
import { ncRepository } from "./nc.repository.js";
import {
    type NCFiltrosContagemInput,
    type NCFiltrosContagemPorEtapaInput,
    type NCFiltrosListagemInput,
    type NCRascunhoInput,
    ncFechamentoSchema,
    ncPublicacaoSchema,
} from "./nc.schema.js";
import { resumoDaNC } from "./resumo-da-nc.js";

// Carrega do banco o que a guarda de fechamento precisa (RN-21): a decisão fica com a função pura
async function carregarDadosFechamento(
    cliente: ClientePrisma,
    naoConformidadeId: string,
    nc: { riscosRevisados: string | null; mudancasSGQ: string | null },
): Promise<DadosFechamentoNC> {
    const filtro = { naoConformidadeId };
    const comoFilho = (filho: { registro: { id: string; codigo: string | null; estado: EstadoRegistro } }) => ({
        id: filho.registro.id,
        codigo: filho.registro.codigo,
        estado: filho.registro.estado,
    });

    return {
        riscosRevisados: nc.riscosRevisados,
        mudancasSGQ: nc.mudancasSGQ,
        temAprovador: await atribuicaoRepository.existeAprovador(cliente, naoConformidadeId),
        classificacoes: (await classificacaoRepository.listarClassificacoes(cliente, filtro)).map(comoFilho),
        investigacoes: (await investigacaoRepository.listarInvestigacoes(cliente, filtro)).map(comoFilho),
        contencoes: (await contencaoRepository.listarContencoes(cliente, filtro)).map(comoFilho),
    };
}

export const ncService = {
    async criarRascunhoNC(ator: Ator, dados: NCRascunhoInput) {
        return prisma.$transaction(async (tx) => {
            const papel = temPapel(ator, "GERENCIAR_RASCUNHO");

            if (!papel) {
                throw new SemPermissaoError("Você não tem permissões suficientes para criar um novo rascunho.");
            }

            await conferirSetor(tx, dados.setorId);

            const registro = await cicloVidaService.criarRascunho(tx, {
                tipo: "NAO_CONFORMIDADE",
                criadoPorId: ator.id,
            });

            const nc = await ncRepository.criar(tx, { id: registro.id, ...dados });

            await atribuicaoRepository.inserirAtribuicao(tx, registro.id, ator.id, ator.id, "COLABORADOR");

            return { ...registro, ...nc };
        });
    },

    async atualizarNC(registroId: string, ator: Ator, dados: NCRascunhoInput) {
        return prisma.$transaction(async (tx) => {
            const registro = await buscarRegistroDoTipoOuFalhar(tx, registroId, "NAO_CONFORMIDADE");

            if (!ESTADOS_EDITAVEIS.includes(registro.estado)) {
                throw new TransicaoInvalidaError('O item precisa estar no status "Rascunho" ou "Aberto".');
            }

            const papel = temPapel(ator, "GERENCIAR_RASCUNHO");
            const atribuicao = await atribuicaoRepository.ehColaborador(tx, registroId, ator.id);

            if (!papel || !atribuicao) {
                throw new SemPermissaoError("Você não tem permissões suficientes para atualizar este rascunho.");
            }

            const ncAntes = await ncRepository.buscarPorId(tx, registroId);
            await conferirSetor(tx, dados.setorId, ncAntes?.setorId ?? undefined);

            const ncAtualizada = await ncRepository.atualizar(tx, registroId, dados);
            // A edição também é gravação no Registro: o atualizadoEm muda (B24), e a trava do B19 recusa editar um item
            // que mudou de estado no meio
            const registroTocado = await registroRepository.atualizar(tx, registroId, registro.estado, {});

            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada[registro.tipo],
                entidadeId: registro.id,
                acao: "EDITAR",
                usuarioId: ator.id,
                antes: ncAntes,
                depois: ncAtualizada,
            });

            return { ...registroTocado, ...ncAtualizada };
        });
    },

    async excluirRascunhoNC(registroId: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            const registroExcluido = await cicloVidaService.excluirRascunho(tx, registroId, "NAO_CONFORMIDADE", ator);

            return registroExcluido;
        });
    },

    async publicarNC(registroId: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            const nc = await ncRepository.buscarPorId(tx, registroId);

            if (nc === null) {
                throw new NaoEncontradoError("Item não encontrado.");
            }

            const registroPublicado = await cicloVidaService.publicar(tx, registroId, "NAO_CONFORMIDADE", ator, () =>
                ncPublicacaoSchema.parse(nc),
            );

            return { ...registroPublicado, ...nc };
        });
    },

    async submeterNC(registroId: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            // Trava a NC antes de ler os filhos: um filho criado no meio espera o envio terminar (RN-51, B29)
            await registroRepository.travar(tx, registroId);
            const nc = await ncRepository.buscarPorId(tx, registroId);

            if (nc === null) {
                throw new NaoEncontradoError("Item não encontrado.");
            }

            const faltando = avaliarFechamentoNC(await carregarDadosFechamento(tx, registroId, nc)).filter(
                (item) => !item.atendido,
            );

            // A guarda roda como validador, depois das checagens de estado, permissão e aprovador do ciclo de vida:
            // quem não pode submeter recebe 403, não a lista
            const registroSubmetido = await cicloVidaService.submeter(tx, registroId, "NAO_CONFORMIDADE", ator, () => {
                if (faltando.length > 0) {
                    throw new TransicaoInvalidaError(
                        "Ainda falta o que está na lista para submeter esta Não Conformidade para fechamento.",
                        faltando,
                    );
                }
                ncFechamentoSchema.parse(nc);
            });

            return { ...registroSubmetido, ...nc };
        });
    },

    // A mesma guarda do submeter, só para ler: a tela mostra o checklist sem tentar submeter (TRD §5)
    async checklistFechamentoNC(registroId: string, ator: Ator) {
        const nc = await ncRepository.buscarPorId(prisma, registroId);

        if (nc === null) {
            throw new NaoEncontradoError("Item não encontrado.");
        }

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        return avaliarFechamentoNC(await carregarDadosFechamento(prisma, registroId, nc));
    },

    // O que aconteceu na NC e nos filhos, pela auditoria (B7). Só os filhos que existem: o rascunho excluído some com o
    // registro, e a linha dele fica fora
    async historicoNC(registroId: string, ator: Ator, pagina: PaginacaoCursorInput) {
        await buscarRegistroDoTipoOuFalhar(prisma, registroId, "NAO_CONFORMIDADE");

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const nc = await ncRepository.buscarComFilhos(prisma, registroId);
        const filhos = [
            ...nc.classificacoes,
            ...nc.contencoes,
            ...nc.investigacoes,
            ...nc.acoesCorretivas,
            ...nc.acoesCorretivas.flatMap((acao) => acao.verificacoes),
        ];
        const codigos = new Map<string, string | null>([
            [nc.id, nc.registro.codigo],
            ...filhos.map((f): [string, string | null] => [f.id, f.registro.codigo]),
        ]);
        const limit = pagina.limit ?? LIMITE_PADRAO_PAGINACAO;
        const linhas = await auditoriaRepository.listarDosRegistros(prisma, [...codigos.keys()], {
            cursor: pagina.cursor,
            limit,
        });

        const historico = linhas.map((linha) => ({
            id: linha.id,
            registradoEm: linha.registradoEm,
            acao: linha.acao,
            tipo: linha.entidade as TipoRegistro,
            registroId: linha.entidadeId,
            codigo: codigos.get(linha.entidadeId) ?? null,
            pessoa: linha.usuario.nome,
        }));
        return paginar(historico, limit);
    },

    // O colaborador desiste do envio: volta a ABERTO, sem decisão registrada (RN-48)
    async retirarNC(registroId: string, ator: Ator) {
        return prisma.$transaction(async (tx) => {
            const registroRetirado = await cicloVidaService.retirar(tx, registroId, "NAO_CONFORMIDADE", ator);
            const nc = await ncRepository.buscarPorId(tx, registroId);

            return { ...registroRetirado, ...nc };
        });
    },

    async decidirNC(registroId: string, ator: Ator, dados: DecisaoInput) {
        return prisma.$transaction(async (tx) => {
            const registroDecidido = await cicloVidaService.decidir(tx, registroId, "NAO_CONFORMIDADE", ator, dados);
            const nc = await ncRepository.buscarPorId(tx, registroId);

            return { ...registroDecidido, ...nc };
        });
    },

    async reabrirNC(registroId: string, ator: Ator, motivo: string) {
        return prisma.$transaction(async (tx) => {
            const registroReaberto = await cicloVidaService.reabrir(tx, registroId, "NAO_CONFORMIDADE", ator, motivo);
            const nc = await ncRepository.buscarPorId(tx, registroId);

            return { ...registroReaberto, ...nc };
        });
    },

    async cancelarNC(registroId: string, ator: Ator, motivo: string) {
        return prisma.$transaction(async (tx) => {
            const registroCancelado = await cicloVidaService.cancelar(tx, registroId, "NAO_CONFORMIDADE", ator, motivo);
            const nc = await ncRepository.buscarPorId(tx, registroId);

            return { ...registroCancelado, ...nc };
        });
    },

    async buscarPorIdNC(registroId: string, ator: Ator) {
        const registro = await buscarRegistroDoTipoOuFalhar(prisma, registroId, "NAO_CONFORMIDADE");

        const papel = temPapel(ator, "VISUALIZAR");

        if (!papel) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        // O registro já foi conferido acima (404 se não existe): a linha da NC existe com ele (chave compartilhada)
        const ncComFilhos = await ncRepository.buscarComFilhos(prisma, registroId);
        const { registro: _registro, classificacoes, contencoes, investigacoes, acoesCorretivas, ...nc } = ncComFilhos;

        const ultimoMotivoReprovacao = await aprovacaoRepository.ultimoMotivoReprovacao(prisma, registroId);

        return { ...registro, ...nc, ultimoMotivoReprovacao, ...resumoDaNC(ncComFilhos, hojeEmSaoPaulo()) };
    },

    async listarNC(ator: Ator, filtros: NCFiltrosListagemInput) {
        const papel = temPapel(ator, "VISUALIZAR");

        if (!papel) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        // Um "hoje" só, para o filtro do vencido e o indicador dizerem o mesmo
        const hoje = hojeEmSaoPaulo();
        const ncs = await ncRepository.listar(prisma, ator.id, filtros, new Date(`${hoje}T00:00:00.000Z`));

        // Na lista, a etapa e os indicadores; os filhos ficam para o detalhe
        const registros = ncs.map((item) => {
            const { registro, classificacoes, contencoes, investigacoes, acoesCorretivas, ...resto } = item;
            const { _count, atribuicoes, ...dadosDoRegistro } = registro;
            const { etapa, indicadores } = resumoDaNC(item, hoje);
            const responsaveis = atribuicoes.map((a) => a.usuario);
            return { ...dadosDoRegistro, ...resto, etapa, indicadores, responsaveis };
        });

        const resultadosPagina = paginar(registros, filtros.limit ?? LIMITE_PADRAO_PAGINACAO);

        return resultadosPagina;
    },

    async contarNC(ator: Ator, filtros: NCFiltrosContagemInput) {
        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        // O mesmo "hoje" da lista, para a aba Vencidas contar o que ela mostra
        const hoje = new Date(`${hojeEmSaoPaulo()}T00:00:00.000Z`);
        const contar = (f: NCFiltrosContagemInput & { minhas?: boolean; vencido?: boolean }) =>
            ncRepository.contar(prisma, ator.id, f, hoje);
        const [todas, minhas, vencidas, abertas, comPrazoVencido] = await Promise.all([
            contar(filtros),
            contar({ ...filtros, minhas: true }),
            contar({ ...filtros, vencido: true }),
            ncRepository.contarAbertas(prisma),
            contar({ vencido: true }),
        ]);

        return { visoes: { todas, minhas, vencidas }, abertas, comPrazoVencido };
    },

    async contarPorEtapa(ator: Ator, filtros: NCFiltrosContagemPorEtapaInput) {
        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const hoje = new Date(`${hojeEmSaoPaulo()}T00:00:00.000Z`);
        // Com a etapa filtrada, as outras etapas não têm NC nenhuma: o banco nem é consultado para elas
        const contagens = await Promise.all(
            Object.values(EtapaNC).map(async (etapa) => {
                const total =
                    filtros.etapa && filtros.etapa !== etapa
                        ? 0
                        : await ncRepository.contar(prisma, ator.id, { ...filtros, etapa }, hoje);
                return [etapa, total] as const;
            }),
        );

        return Object.fromEntries(contagens) as Record<EtapaNC, number>;
    },
};
