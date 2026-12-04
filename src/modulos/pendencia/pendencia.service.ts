import type { Ator } from "../../compartilhado/entidades/ator.js";
import type { TipoRegistro } from "../../compartilhado/entidades/tipos-registro.js";
import { SemPermissaoError } from "../../compartilhado/errors/errors.js";
import { temPapel } from "../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { portoesPorTipo } from "../../compartilhado/registro/portoes.js";
import { telaInicial } from "../auth/tela-inicial.js";
import { pendenciaRepository } from "./pendencia.repository.js";
import type { TipoPendencia } from "./pendencia.schema.js";

export const TETO_PENDENCIAS = 200;

// Os tipos que passam por aprovação: a Verificação conclui direto e nunca entra na triagem
const TIPOS_COM_APROVACAO = (Object.keys(portoesPorTipo) as TipoRegistro[]).filter(
    (tipo) => portoesPorTipo[tipo].length > 0,
);

type Item = Awaited<ReturnType<typeof pendenciaRepository.rascunhos>>[number];
const comTipo = (tipo: TipoPendencia, itens: Item[]) => itens.map((item) => ({ tipo, ...item, motivo: null }));

export const pendenciaService = {
    // As pendências da pessoa (esquema-backend §4.4), na ordem de urgência. Cada consulta lê um a mais que o teto: se
    // a soma passar dele, a lista sai cortada e diz isso
    async listar(ator: Ator) {
        if (!telaInicial(ator.papeis, null).telasIniciais.includes("PENDENCIAS")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para ver pendências.");
        }

        const leitura = TETO_PENDENCIAS + 1;
        const [aprovar, abertos, rascunhos, triagem] = await Promise.all([
            pendenciaRepository.aprovar(prisma, ator.id, leitura),
            pendenciaRepository.abertosComUltimaDecisao(prisma, ator.id),
            pendenciaRepository.rascunhos(prisma, ator.id, leitura),
            // A triagem é de quem pode definir o aprovador (APROVADOR, GERENTE)
            temPapel(ator, "DEFINIR_APROVADOR")
                ? pendenciaRepository.semAprovador(prisma, TIPOS_COM_APROVACAO, leitura)
                : [],
        ]);

        // Corrigir: a última decisão do item é uma reprovação
        const corrigir = abertos
            .filter((item) => item.ultimaDecisao?.decisao === "REPROVADO")
            .map(({ ultimaDecisao, ...item }) => ({
                tipo: "CORRIGIR" as const,
                ...item,
                motivo: ultimaDecisao?.motivo ?? null,
            }));

        const itens = [
            ...comTipo("APROVAR", aprovar),
            ...corrigir,
            ...comTipo("CONTINUAR_RASCUNHO", rascunhos),
            ...comTipo("TRIAGEM", triagem),
        ];

        return { itens: itens.slice(0, TETO_PENDENCIAS), cortada: itens.length > TETO_PENDENCIAS };
    },
};
