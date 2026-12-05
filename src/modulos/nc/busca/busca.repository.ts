import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { COMO_ITEM, paraItem } from "../../pendencia/pendencia.repository.js";

export const buscaRepository = {
    // Só os publicados, do mais novo ao mais antigo: o código nasce na publicação, e o rascunho, sem ele, fica de fora
    // pelos dois filtros (RN-11)
    async porCodigo(cliente: ClientePrisma, q: string | undefined, limit: number) {
        const registros = await cliente.registro.findMany({
            where: { codigo: q ? { contains: q, mode: "insensitive" } : { not: null } },
            select: COMO_ITEM,
            orderBy: { id: "desc" },
            take: limit,
        });
        return registros.map(paraItem);
    },
};
