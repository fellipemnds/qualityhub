import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import type { EstadoRegistro } from "../../generated/prisma/client.js";
import { COMO_ITEM, paraItem } from "../pendencia/pendencia.repository.js";

// Aberta para os relatórios: publicada e não terminada (o rascunho não é evidência, RN-10)
const EM_ANDAMENTO: EstadoRegistro[] = ["ABERTO", "EM_APROVACAO"];

export const relatorioRepository = {
    // shortcut: lê todas as NCs abertas e conta no service; trocar por groupBy se passarem de alguns milhares
    async ncsAbertas(cliente: ClientePrisma) {
        return cliente.naoConformidade.findMany({
            where: { registro: { estado: { in: EM_ANDAMENTO } } },
            select: { origem: true, setor: { select: { id: true, nome: true } } },
        });
    },

    // Pela ordem de criação, com o teto que o service passar; o service ordena pelo prazo
    async atrasados(cliente: ClientePrisma, hoje: Date, teto: number) {
        const vencido = { prazo: { lt: hoje } };
        const registros = await cliente.registro.findMany({
            where: {
                estado: { in: EM_ANDAMENTO },
                OR: [{ acaoCorretiva: vencido }, { verificacao: vencido }],
            },
            select: {
                ...COMO_ITEM,
                atribuicoes: {
                    where: { funcao: "COLABORADOR" },
                    select: { usuario: { select: { id: true, nome: true } } },
                    orderBy: { atribuidoEm: "asc" },
                },
            },
            orderBy: { id: "asc" },
            take: teto,
        });
        return registros.map((r) => ({ ...paraItem(r), responsaveis: r.atribuicoes.map((a) => a.usuario) }));
    },
};
