import { randomUUID } from "node:crypto";
import { armazenamento } from "../../compartilhado/armazenamento/armazenamento.js";
import { atribuicaoRepository } from "../../compartilhado/atribuicao/atribuicao.repository.js";
import { auditoriaRepository } from "../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../compartilhado/auditoria/entidades-auditadas.js";
import type { Acao } from "../../compartilhado/entidades/acoes.js";
import type { Ator } from "../../compartilhado/entidades/ator.js";
import type { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";
import {
    NaoEncontradoError,
    SemPermissaoError,
    TransicaoInvalidaError,
    ValidacaoError,
} from "../../compartilhado/errors/errors.js";
import { temPapel } from "../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import { buscarRegistroDoTipoOuFalhar } from "../../compartilhado/registro/buscar-registro-do-tipo.js";
import { ESTADOS_EDITAVEIS } from "../../compartilhado/registro/estados-editaveis.js";
import {
    LIMITE_PADRAO_PAGINACAO,
    type PaginacaoCursorInput,
    paginar,
} from "../../compartilhado/registro/paginacao-cursor.js";
import { registroRepository } from "../../compartilhado/registro/registro.repository.js";
import { anexoRepository } from "./anexo.repository.js";
import type { AnexosDaNCQuery } from "./anexo.schema.js";
import { detectarTipoDoArquivo } from "./tipo-do-arquivo.js";

// Quem preenche cada tipo: anexar e remover é editar o item (TRD §8.2), com o mesmo papel da edição dele
const ACAO_DE_EDITAR: Record<TipoRegistro, Acao> = {
    NAO_CONFORMIDADE: "GERENCIAR_RASCUNHO",
    CONTENCAO: "GERENCIAR_RASCUNHO",
    CLASSIFICACAO: "CLASSIFICAR",
    INVESTIGACAO: "GERENCIAR_RASCUNHO",
    ACAO_CORRETIVA: "GERENCIAR_RASCUNHO",
    VERIFICACAO: "CONCLUIR_VERIFICACAO",
};

// As conferências da edição do item, na ordem dos services (404, estado, papel e colaborador). Item FECHADO nunca está
// entre os editáveis: não ganha nem perde anexo (RN-45)
async function conferirEdicao(cliente: ClientePrisma, registroId: string, ator: Ator) {
    const registro = await registroRepository.buscarPorId(cliente, registroId);

    if (registro === null) {
        throw new NaoEncontradoError("Item não encontrado.");
    }

    if (!ESTADOS_EDITAVEIS.includes(registro.estado)) {
        throw new TransicaoInvalidaError('O item precisa estar no status "Rascunho" ou "Aberto".');
    }

    const papel = temPapel(ator, ACAO_DE_EDITAR[registro.tipo]);
    const colaborador = await atribuicaoRepository.ehColaborador(cliente, registroId, ator.id);

    if (!papel || !colaborador) {
        throw new SemPermissaoError("Só quem colabora no item pode mudar os anexos dele.");
    }

    return registro;
}

const semChave = <T extends { chave: string }>({ chave: _chave, ...anexo }: T) => anexo;

export const anexoService = {
    async enviar(registroId: string, ator: Ator, nomeOriginal: string, conteudo: Buffer) {
        // Antes de gravar o arquivo: quem não pode anexar não ocupa o disco
        await conferirEdicao(prisma, registroId, ator);

        const tipoMime = detectarTipoDoArquivo(conteudo);
        if (tipoMime === null) {
            throw new ValidacaoError("O arquivo precisa ser uma foto (JPEG, PNG ou WebP) ou um PDF.");
        }

        const chave = randomUUID();
        await armazenamento.salvar(chave, conteudo);

        try {
            return await prisma.$transaction(async (tx) => {
                // De novo, dentro da transação, e gravando no registro: o estado lido aqui é o que a trava do B19
                // confere, e o anexo enviado durante o envio para aprovação é recusado
                const registro = await conferirEdicao(tx, registroId, ator);
                await registroRepository.atualizar(tx, registroId, registro.estado, {});
                const anexo = await anexoRepository.criar(tx, {
                    registroId,
                    nomeOriginal,
                    tipoMime,
                    tamanhoBytes: conteudo.length,
                    chave,
                    enviadoPorId: ator.id,
                });
                await auditoriaRepository.registrar(tx, {
                    entidade: EntidadeAuditada[registro.tipo],
                    entidadeId: registroId,
                    acao: "ADICIONAR_ANEXO",
                    usuarioId: ator.id,
                    antes: undefined,
                    depois: semChave(anexo),
                });

                return semChave(anexo);
            });
        } catch (erro) {
            // O banco recusou: o arquivo não fica órfão no disco (TRD §8.2)
            await armazenamento.apagar(chave);
            throw erro;
        }
    },

    async listar(registroId: string, ator: Ator, paginacao: PaginacaoCursorInput) {
        const registro = await registroRepository.buscarPorId(prisma, registroId);

        if (registro === null) {
            throw new NaoEncontradoError("Item não encontrado.");
        }

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const limit = paginacao.limit ?? LIMITE_PADRAO_PAGINACAO;
        const anexos = await anexoRepository.listarDoRegistro(prisma, registroId, paginacao.cursor, limit);

        return paginar(anexos.map(semChave), limit);
    },

    async listarDaNC(ncId: string, ator: Ator, { busca, cursor, limit: pedido }: AnexosDaNCQuery) {
        await buscarRegistroDoTipoOuFalhar(prisma, ncId, "NAO_CONFORMIDADE");

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const limit = pedido ?? LIMITE_PADRAO_PAGINACAO;
        const anexos = await anexoRepository.listarDaNC(prisma, ncId, { busca, cursor, limit });

        return paginar(anexos.map(semChave), limit);
    },

    // O anexo com a chave, para o controller ler o arquivo; quem vê o item vê os anexos dele (RN-45)
    async buscarParaBaixar(id: string, ator: Ator) {
        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const anexo = await anexoRepository.buscarPorId(prisma, id);

        if (anexo === null) {
            throw new NaoEncontradoError("Anexo não encontrado.");
        }

        return anexo;
    },

    async remover(id: string, ator: Ator) {
        const chave = await prisma.$transaction(async (tx) => {
            const anexo = await anexoRepository.buscarPorId(tx, id);

            if (anexo === null) {
                throw new NaoEncontradoError("Anexo não encontrado.");
            }

            const registro = await conferirEdicao(tx, anexo.registroId, ator);
            await registroRepository.atualizar(tx, anexo.registroId, registro.estado, {});
            await anexoRepository.excluir(tx, id);
            await auditoriaRepository.registrar(tx, {
                entidade: EntidadeAuditada[registro.tipo],
                entidadeId: anexo.registroId,
                acao: "REMOVER_ANEXO",
                usuarioId: ator.id,
                antes: semChave(anexo),
                depois: undefined,
            });

            return anexo.chave;
        });

        // Depois de a remoção valer no banco: se o apagar falhar, sobra um arquivo sem registro, e nunca o contrário
        await armazenamento.apagar(chave);
    },
};
