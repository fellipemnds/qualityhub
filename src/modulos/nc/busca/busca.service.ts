import type { Ator } from "../../../compartilhado/entidades/ator.js";
import { SemPermissaoError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { buscaRepository } from "./busca.repository.js";
import type { BuscaQuery } from "./busca.schema.js";

// A sugestão do # mostra poucos: quem não achou digita mais do código (L4)
const ITENS_DA_BUSCA = 10;

export const buscaService = {
    async buscar(ator: Ator, { q }: BuscaQuery) {
        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const itens = await buscaRepository.porCodigo(prisma, q, ITENS_DA_BUSCA);
        return { itens: itens.map(({ registro: { id, tipo, codigo }, texto }) => ({ id, tipo, codigo, texto })) };
    },
};
