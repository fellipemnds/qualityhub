import { auditoriaRepository } from "../../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../../compartilhado/auditoria/entidades-auditadas.js";
import type { Ator } from "../../../compartilhado/entidades/ator.js";
import { NaoEncontradoError, SemPermissaoError, TransicaoInvalidaError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { buscarRegistroDoTipoOuFalhar } from "../../../compartilhado/registro/buscar-registro-do-tipo.js";
import {
    LIMITE_PADRAO_PAGINACAO,
    type PaginacaoCursorInput,
    paginar,
} from "../../../compartilhado/registro/paginacao-cursor.js";
import { usuarioRepository } from "../../usuario/usuario.repository.js";
import { eventosDaNC } from "../nc/eventos-da-nc.js";
import { comentarioRepository, violouChaveEstrangeira } from "./comentario.repository.js";
import type { ComentarInput, EditarComentarioInput, FeedQuery } from "./comentario.schema.js";
import { mencoesDoConteudo } from "./conteudo.schema.js";

type Mencoes = ReturnType<typeof mencoesDoConteudo>;

// Trava e lê o comentário, na transação de quem vai editar ou excluir
async function travarOuFalhar(tx: ClientePrisma, id: string) {
    await comentarioRepository.travar(tx, id);
    const comentario = await comentarioRepository.buscarPorId(tx, id);

    if (comentario === null) {
        throw new NaoEncontradoError("Comentário não encontrado.");
    }

    return comentario;
}

// As menções da D-6 e da D-7, conferidas na transação que grava o comentário: 409 com o nome e o motivo. A pessoa e
// o anexo ficam travados até gravar (A7): quem inativa a pessoa ou exclui o anexo espera
async function conferirMencoes(tx: ClientePrisma, ncId: string, { pessoas, itens, anexos }: Mencoes) {
    if (pessoas.length > 0) {
        await usuarioRepository.travarParaEscolha(tx, pessoas);
        const lidas = await comentarioRepository.pessoasParaMencao(tx, pessoas);
        for (const id of pessoas) {
            const pessoa = lidas.find((lida) => lida.id === id);
            if (pessoa === undefined) {
                throw new TransicaoInvalidaError("Uma das pessoas mencionadas não existe.");
            }
            if (pessoa.desativadoEm !== null) {
                throw new TransicaoInvalidaError(`${pessoa.nome} está inativa e não pode ser mencionada.`);
            }
            // Quem comenta: o visualizador não tem a tela de Pendências, e a menção nunca chegaria (Matthew, 2026-12-05)
            if (!temPapel({ id, papeis: pessoa.papeisRecebidos.map((r) => r.papel) }, "COMENTAR")) {
                throw new TransicaoInvalidaError(
                    `${pessoa.nome} não comenta nas NCs nem tem as Pendências, então não pode ser mencionada.`,
                );
            }
        }
    }

    if (itens.length > 0) {
        const lidos = await comentarioRepository.registrosParaMencao(tx, itens);
        if (lidos.length !== itens.length) {
            throw new TransicaoInvalidaError("Um dos itens mencionados não existe.");
        }
        if (lidos.some((item) => item.estado === "RASCUNHO" || item.codigo === null)) {
            throw new TransicaoInvalidaError("Um rascunho não pode ser mencionado: ele ainda não tem código.");
        }
    }

    if (anexos.length > 0 && (await comentarioRepository.travarAnexosDaNC(tx, ncId, anexos)) !== anexos.length) {
        throw new TransicaoInvalidaError("Só os anexos desta NC e dos itens dela podem ser mencionados.");
    }
}

// O autor mexe no próprio comentário enquanto puder comentar: quem ficou só visualizador perde a edição (RN-31)
const ehAutorQueComenta = (ator: Ator, autorId: string) => ator.id === autorId && temPapel(ator, "COMENTAR");

export const comentarioService = {
    // Comentar não trava nem toca a NC (B19): não é transição nem edição dela, e tocar o atualizadoEm daria 409 a quem
    // a envia para aprovação ao mesmo tempo
    async comentar(ncId: string, ator: Ator, { conteudo, respostaAId }: ComentarInput) {
        const nc = await buscarRegistroDoTipoOuFalhar(prisma, ncId, "NAO_CONFORMIDADE");

        // O rascunho ainda não existe para os outros (spec D-4)
        if (nc.estado === "RASCUNHO") {
            throw new TransicaoInvalidaError("Publique a NC antes de comentar.");
        }

        if (!temPapel(ator, "COMENTAR")) {
            throw new SemPermissaoError("Você não tem permissão para comentar.");
        }

        let raizId: string | null = null;
        if (respostaAId !== undefined) {
            const alvo = await comentarioRepository.buscarPorId(prisma, respostaAId);
            if (alvo === null || alvo.naoConformidadeId !== ncId) {
                throw new NaoEncontradoError("Comentário não encontrado.");
            }
            raizId = alvo.respostaAId ?? alvo.id;
        }

        const mencoes = mencoesDoConteudo(conteudo);
        return prisma.$transaction(async (tx) => {
            await conferirMencoes(tx, ncId, mencoes);

            // O raiz pode ser excluído entre a leitura e a gravação: a chave estrangeira recusa, e a resposta fica sem
            // alvo
            return comentarioRepository
                .criar(tx, { naoConformidadeId: ncId, autorId: ator.id, conteudo, respostaAId: raizId }, mencoes)
                .catch((erro) => {
                    throw violouChaveEstrangeira(erro) ? new NaoEncontradoError("Comentário não encontrado.") : erro;
                });
        });
    },

    // Sem conferir o estado da NC: o comentário continua editável depois do fechamento (RN-37)
    async editar(id: string, ator: Ator, { conteudo }: EditarComentarioInput) {
        return prisma.$transaction(async (tx) => {
            const comentario = await travarOuFalhar(tx, id);

            if (!ehAutorQueComenta(ator, comentario.autor.id)) {
                throw new SemPermissaoError("Só quem escreveu o comentário pode editá-lo.");
            }

            // Só a menção que entrou agora é conferida (B41): a que já estava fica, mesmo que a pessoa tenha sido
            // inativada ou o anexo excluído depois; corrigir um erro de digitação não obriga a apagar quem foi citado
            const mencoes = mencoesDoConteudo(conteudo);
            const antes = mencoesDoConteudo(comentario.conteudo);
            const novas = (lista: string[], velhas: string[]) => lista.filter((x) => !velhas.includes(x));
            await conferirMencoes(tx, comentario.naoConformidadeId, {
                pessoas: novas(mencoes.pessoas, antes.pessoas),
                itens: novas(mencoes.itens, antes.itens),
                anexos: novas(mencoes.anexos, antes.anexos),
            });
            // O anexo excluído continua no texto ("anexo removido", D-7), mas sem a linha de menção: a chave
            // estrangeira a recusaria. Travados, para não sair entre ler e gravar (A7)
            const anexos = await comentarioRepository.travarAnexosQueExistem(tx, mencoes.anexos);

            return comentarioRepository.atualizar(tx, id, ator.id, conteudo, { ...mencoes, anexos });
        });
    },

    async excluir(id: string, ator: Ator) {
        await prisma.$transaction(async (tx) => {
            const comentario = await travarOuFalhar(tx, id);

            if (!ehAutorQueComenta(ator, comentario.autor.id) && !ator.papeis.includes("GERENTE")) {
                throw new SemPermissaoError("Só quem escreveu o comentário ou o gerente pode excluí-lo.");
            }

            // As respostas prendem o raiz pela chave estrangeira (RESTRICT): a que chegou no meio também
            await comentarioRepository.excluir(tx, id).catch((erro) => {
                throw violouChaveEstrangeira(erro)
                    ? new TransicaoInvalidaError("Um comentário com respostas não pode ser excluído.")
                    : erro;
            });
            // Na trilha da NC, como o anexo: o feed mostra a exclusão, e o texto fica só aqui
            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada.NAO_CONFORMIDADE,
                entidadeId: comentario.naoConformidadeId,
                acao: "EXCLUIR_COMENTARIO",
                usuarioId: ator.id,
                antes: comentario,
            });
        });
    },

    async marcarMencoesVistas(ncId: string, ator: Ator) {
        await buscarRegistroDoTipoOuFalhar(prisma, ncId, "NAO_CONFORMIDADE");

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        await comentarioRepository.marcarMencoesVistas(prisma, ncId, ator.id);
    },

    // O resto de um fio, depois das respostas que o feed já trouxe (L4). O comentário vem antes do papel, como no feed
    async respostas(id: string, ator: Ator, { cursor, limit: pedido }: PaginacaoCursorInput) {
        if ((await comentarioRepository.buscarPorId(prisma, id)) === null) {
            throw new NaoEncontradoError("Comentário não encontrado.");
        }

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const limit = pedido ?? LIMITE_PADRAO_PAGINACAO;
        return paginar(await comentarioRepository.listarRespostas(prisma, id, { cursor, limit }), limit);
    },

    // A linha do tempo da NC (RF-11, Q25): os eventos da auditoria e os comentários, juntos pelo id. Os dois são UUIDv7,
    // então o id é a ordem do tempo e serve de cursor único: cada fonte traz até limit + 1 linhas antes do cursor, e a
    // junção corta no limit
    async feed(ncId: string, ator: Ator, { cursor, limit: pedido, item, tipo }: FeedQuery) {
        await buscarRegistroDoTipoOuFalhar(prisma, ncId, "NAO_CONFORMIDADE");

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const limit = pedido ?? LIMITE_PADRAO_PAGINACAO;
        const pagina = { cursor, limit };
        // Com o item, o eventosDaNC também o confere (404 se de fora da NC), mesmo pedindo só os comentários
        const eventos =
            tipo === "COMENTARIOS" && item === undefined ? [] : await eventosDaNC(prisma, ncId, pagina, item);
        // O comentário é da NC, não do item: com o filtro por item, só os eventos
        const comentarios =
            tipo === "EVENTOS" || item !== undefined
                ? []
                : await comentarioRepository.listarRaizesDaNC(prisma, ncId, pagina);

        const linhas = [
            ...(tipo === "COMENTARIOS" ? [] : eventos).map((evento) => ({
                tipo: "EVENTO" as const,
                id: evento.id,
                evento,
            })),
            ...comentarios.map((comentario) => ({ tipo: "COMENTARIO" as const, ...comentario })),
        ];
        // O < do JS, e nunca o localeCompare: para UUID minúsculo com os hífens no mesmo lugar, ele ordena como o banco
        linhas.sort((a, b) => (a.id < b.id ? 1 : -1));

        return paginar(linhas, limit);
    },
};
