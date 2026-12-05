import type { ClientePrisma } from "../../compartilhado/prisma/tipos.js";
import type { EstadoRegistro } from "../../generated/prisma/client.js";
import { COMO_ITEM, paraItem } from "../pendencia/pendencia.repository.js";

// Aberta para os relatórios: publicada e não terminada (o rascunho não é evidência, RN-10)
const EM_ANDAMENTO: EstadoRegistro[] = ["ABERTO", "EM_APROVACAO"];

// Publicada e não cancelada: o que conta como NC aberta no período (spec C-5 §2)
const PUBLICADA: EstadoRegistro[] = [...EM_ANDAMENTO, "FECHADO"];

export const relatorioRepository = {
    // shortcut: lê as NCs do período e conta no service; trocar por groupBy se passarem de alguns milhares
    async ncsDetectadas(cliente: ClientePrisma, de: Date, ate: Date) {
        return cliente.naoConformidade.findMany({
            where: { detectadoEm: { gte: de, lte: ate }, registro: { estado: { in: PUBLICADA } } },
            select: { origem: true, setor: { select: { id: true, nome: true } } },
        });
    },

    // O dia da primeira NC publicada e não cancelada (nulo sem nenhuma)
    async inicioDoHistorico(cliente: ClientePrisma) {
        const { _min } = await cliente.naoConformidade.aggregate({
            where: { registro: { estado: { in: PUBLICADA } } },
            _min: { detectadoEm: true },
        });
        return _min.detectadoEm;
    },

    // shortcut: traz os fechamentos dos dois períodos e a média sai no service; trocar por SQL se passarem de milhares
    // Os fechamentos aprovados de NC entre os instantes (o service recorta pelo dia em São Paulo), com a detecção e a
    // última classificação concluída
    async fechamentosDeNC(cliente: ClientePrisma, desde: Date, antes: Date) {
        return cliente.aprovacao.findMany({
            where: {
                portao: "FECHAMENTO",
                decisao: "APROVADO",
                decididoEm: { gte: desde, lt: antes },
                registro: { naoConformidade: { detectadoEm: { not: null } } },
            },
            select: {
                registroId: true,
                decididoEm: true,
                registro: {
                    select: {
                        naoConformidade: {
                            select: {
                                detectadoEm: true,
                                classificacoes: {
                                    where: { registro: { estado: "FECHADO" } },
                                    select: { valor: true },
                                    orderBy: { registro: { criadoEm: "desc" } },
                                    take: 1,
                                },
                            },
                        },
                    },
                },
            },
        });
    },

    // As verificações concluídas com o dia da verificação entre os dois (o verificadoEm é dia de calendário)
    async verificacoesConcluidas(cliente: ClientePrisma, de: Date, ate: Date) {
        return cliente.verificacao.findMany({
            where: { verificadoEm: { gte: de, lte: ate }, resultado: { not: null }, registro: { estado: "FECHADO" } },
            select: { resultado: true, verificadoEm: true },
        });
    },

    // As reaberturas de NC entre os instantes (o service recorta pelo dia em São Paulo)
    async reaberturasDeNC(cliente: ClientePrisma, desde: Date, antes: Date) {
        return cliente.reabertura.findMany({
            where: { registro: { tipo: "NAO_CONFORMIDADE" }, reabertoEm: { gte: desde, lt: antes } },
            select: { registroId: true, reabertoEm: true },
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
