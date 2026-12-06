import type { Ator } from "../../../compartilhado/entidades/ator.js";
import { SemPermissaoError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { buscaRepository } from "./busca.repository.js";
import type { BuscaQuery } from "./busca.schema.js";

// A sugestão do # e a janela de busca mostram poucos: quem não achou digita mais ou escolhe o tipo (L4)
const ITENS_DA_BUSCA = 10;

export const buscaService = {
    async buscar(ator: Ator, { q, tipo }: BuscaQuery) {
        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const [itens, contagens] = await Promise.all([
            buscaRepository.buscar(prisma, q, tipo, ITENS_DA_BUSCA),
            buscaRepository.contarPorTipo(prisma, q),
        ]);
        return {
            itens: itens.map(({ registro, texto, nc }) => ({
                ...registro,
                texto,
                nc: { id: nc.id, codigo: nc.codigo },
            })),
            contagens,
        };
    },
};
