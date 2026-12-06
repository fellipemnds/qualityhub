import { randomUUID } from "node:crypto";
import { buffer } from "node:stream/consumers";
import { armazenamento } from "../../compartilhado/armazenamento/armazenamento.js";
import { auditoriaRepository } from "../../compartilhado/auditoria/auditoria.repository.js";
import { EntidadeAuditada } from "../../compartilhado/auditoria/entidades-auditadas.js";
import type { Ator } from "../../compartilhado/entidades/ator.js";
import { NaoEncontradoError, SemPermissaoError, ValidacaoError } from "../../compartilhado/errors/errors.js";
import { temPapel } from "../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { detectarTipoDoArquivo, TipoDeAnexo } from "../anexo/tipo-do-arquivo.js";
import { authService } from "../auth/auth.service.js";
import { usuarioRepository } from "../usuario/usuario.repository.js";
import { usuarioService } from "../usuario/usuario.service.js";
import { dimensoesDaImagem } from "./dimensoes-da-imagem.js";
import { removerFotoNaTransacao } from "./remover-foto.js";

// O lado máximo da foto (pergunta 2): o navegador já manda 512 px; acima disto, só alguém fora da tela
export const LADO_MAXIMO = 1024;

const FOTO_NAO_ENCONTRADA = "Foto não encontrada.";

// O tipo pelos bytes (a extensão e o tipo declarado mentem), só os três de imagem: o PDF que a detecção aceita como
// anexo não é foto, e o SVG nunca passa
function tipoDaFoto(conteudo: Uint8Array) {
    const tipo = detectarTipoDoArquivo(conteudo);
    return tipo === null || tipo === TipoDeAnexo.PDF ? null : tipo;
}

export const fotoService = {
    // A ordem do plano C-6 §3: confere, salva o arquivo novo fora da transação, grava a chave com a pessoa travada e,
    // depois do commit, apaga o arquivo antigo. A trava faz duas trocas ao mesmo tempo (clique duplo, duas abas, ou a
    // troca e a remoção do ADMIN) passarem uma depois da outra: cada uma lê a chave que a outra gravou
    async trocarMinhaFoto(ator: Ator, conteudo: Buffer) {
        const tipoMime = tipoDaFoto(conteudo);
        if (tipoMime === null) {
            throw new ValidacaoError("A foto precisa ser uma imagem JPEG, PNG ou WebP.");
        }
        const dimensoes = dimensoesDaImagem(conteudo, tipoMime);
        if (dimensoes === null) {
            throw new ValidacaoError("Não deu para ler o tamanho da imagem: tente outra foto.");
        }
        if (dimensoes.largura > LADO_MAXIMO || dimensoes.altura > LADO_MAXIMO) {
            throw new ValidacaoError(`A foto pode ter no máximo ${LADO_MAXIMO} × ${LADO_MAXIMO} pixels.`);
        }

        const chave = randomUUID();
        await armazenamento.salvar(chave, conteudo);

        let antiga: string | null;
        try {
            antiga = await prisma.$transaction(async (tx) => {
                await usuarioRepository.travar(tx, ator.id);
                const atual = await usuarioRepository.buscarFoto(tx, ator.id);
                await usuarioRepository.gravarFoto(tx, ator.id, chave);
                // Na trilha, o tipo e o tamanho; a chave não (ela abre o arquivo)
                await auditoriaRepository.registrar(tx, {
                    entidade: EntidadeAuditada.USUARIO,
                    entidadeId: ator.id,
                    acao: "TROCAR_FOTO",
                    usuarioId: ator.id,
                    antes: undefined,
                    depois: { tipoMime, tamanhoBytes: conteudo.length },
                });
                return atual?.foto ?? null;
            });
        } catch (erro) {
            // O banco recusou: o arquivo novo não fica sem dono no disco
            await armazenamento.apagar(chave);
            throw erro;
        }
        if (antiga !== null) await armazenamento.apagar(antiga);

        return authService.eu(ator);
    },

    async removerMinhaFoto(ator: Ator) {
        const chave = await prisma.$transaction(async (tx) => {
            await usuarioRepository.travar(tx, ator.id);
            return removerFotoNaTransacao(tx, ator.id, ator.id);
        });
        if (chave !== null) await armazenamento.apagar(chave);

        return authService.eu(ator);
    },

    // O ADMIN tira a foto de alguém (RN-53). A permissão antes da busca: quem não pode não descobre se o id existe
    async removerFotoDoUsuario(ator: Ator, id: string) {
        if (!temPapel(ator, "GERENCIAR_USUARIOS")) {
            throw new SemPermissaoError("Você não possui os privilégios necessários para esta ação.");
        }

        const chave = await prisma.$transaction(async (tx) => {
            await usuarioRepository.travar(tx, id);
            if ((await usuarioRepository.buscarFoto(tx, id)) === null) {
                throw new NaoEncontradoError("Usuário não encontrado.");
            }
            return removerFotoNaTransacao(tx, id, ator.id);
        });
        if (chave !== null) await armazenamento.apagar(chave);

        return usuarioService.buscarUsuario(ator, id);
    },

    // Qualquer pessoa com sessão vê a foto de qualquer outra (RN-53: só quem usa o sistema). O tipo sai dos bytes de
    // novo, e não de uma coluna: o que vai no content-type é sempre o que o arquivo é
    async verFoto(id: string, avisar: (mensagem: string) => void) {
        const usuario = await usuarioRepository.buscarFoto(prisma, id);
        if (usuario?.foto == null) throw new NaoEncontradoError(FOTO_NAO_ENCONTRADA);

        let conteudo: Buffer;
        try {
            conteudo = await buffer(armazenamento.ler(usuario.foto));
        } catch {
            // O arquivo sumiu do disco: um 404 com aviso no log, e não um 500 a cada avatar na tela
            avisar(`A foto da pessoa ${id} não está no disco.`);
            throw new NaoEncontradoError(FOTO_NAO_ENCONTRADA);
        }
        const tipoMime = tipoDaFoto(conteudo);
        if (tipoMime === null) throw new NaoEncontradoError(FOTO_NAO_ENCONTRADA);

        return { tipoMime, conteudo };
    },
};
