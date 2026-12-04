import type { ZodType } from "zod";
import { atribuicaoRepository } from "../../../compartilhado/atribuicao/atribuicao.repository.js";
import type { Ator } from "../../../compartilhado/entidades/ator.js";
import type { TipoRegistro } from "../../../compartilhado/entidades/tipos-registro.js";
import { NaoEncontradoError, SemPermissaoError } from "../../../compartilhado/errors/errors.js";
import { temPapel } from "../../../compartilhado/permissoes/pode-executar.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import type { ClientePrisma } from "../../../compartilhado/prisma/tipos.js";
import { registroRepository } from "../../../compartilhado/registro/registro.repository.js";
import { acaoCorretivaRepository } from "../acao-corretiva/acao-corretiva.repository.js";
import {
    acaoCorretivaExecucaoSchema,
    acaoCorretivaPlanoSchema,
    acaoCorretivaPublicacaoSchema,
} from "../acao-corretiva/acao-corretiva.schema.js";
import { classificacaoRepository } from "../classificacao/classificacao.repository.js";
import { classificacaoFechamentoSchema, classificacaoPublicacaoSchema } from "../classificacao/classificacao.schema.js";
import { contencaoRepository } from "../contencao/contencao.repository.js";
import { contencaoFechamentoSchema, contencaoPublicacaoSchema } from "../contencao/contencao.schema.js";
import { avaliarSubmissaoInvestigacao } from "../investigacao/avaliar-submissao.js";
import { investigacaoRepository } from "../investigacao/investigacao.repository.js";
import { investigacaoFechamentoSchema, investigacaoPublicacaoSchema } from "../investigacao/investigacao.schema.js";
import { carregarDadosSubmissao } from "../investigacao/investigacao.service.js";
import { verificacaoRepository } from "../verificacao/verificacao.repository.js";
import { verificacaoConclusaoSchema } from "../verificacao/verificacao.schema.js";
import { proximaTransicao, type TransicaoComFalta } from "./proxima-transicao.js";

type Regras = {
    buscar: (tx: ClientePrisma, id: string) => Promise<unknown>;
    schemas: Partial<Record<TransicaoComFalta, ZodType>>;
};

// O mesmo schema que cada transição aplica ao item guardado (os services de cada tipo): o "o que falta" não tem
// regra própria, só lê a do clique
const REGRAS: Record<Exclude<TipoRegistro, "NAO_CONFORMIDADE">, Regras> = {
    CONTENCAO: {
        buscar: contencaoRepository.buscarPorId,
        schemas: { PUBLICAR: contencaoPublicacaoSchema, SUBMETER: contencaoFechamentoSchema },
    },
    CLASSIFICACAO: {
        buscar: classificacaoRepository.buscarPorId,
        schemas: { PUBLICAR: classificacaoPublicacaoSchema, CONCLUIR: classificacaoFechamentoSchema },
    },
    INVESTIGACAO: {
        buscar: investigacaoRepository.buscarPorId,
        schemas: { PUBLICAR: investigacaoPublicacaoSchema, SUBMETER: investigacaoFechamentoSchema },
    },
    ACAO_CORRETIVA: {
        buscar: acaoCorretivaRepository.buscarPorId,
        schemas: {
            PUBLICAR: acaoCorretivaPublicacaoSchema,
            SUBMETER: acaoCorretivaPlanoSchema,
            FINALIZAR_EXECUCAO: acaoCorretivaExecucaoSchema,
        },
    },
    VERIFICACAO: {
        buscar: verificacaoRepository.buscarPorId,
        schemas: { CONCLUIR: verificacaoConclusaoSchema },
    },
};

export const oQueFaltaService = {
    // O que a próxima transição de quem preenche recusaria hoje, sem tentar (B6): o aprovador (só o envio pede), a
    // guarda que olha outras linhas (a da investigação) e os campos do item. Só leitura, para a tela mostrar antes
    async oQueFalta(registroId: string, ator: Ator) {
        const registro = await registroRepository.buscarPorId(prisma, registroId);

        if (registro === null) {
            throw new NaoEncontradoError("Item não encontrado.");
        }

        if (!temPapel(ator, "VISUALIZAR")) {
            throw new SemPermissaoError("Você não tem permissões suficientes para visualizar.");
        }

        const planoAprovado =
            registro.tipo === "ACAO_CORRETIVA" && (await acaoCorretivaRepository.planoAprovado(prisma, registroId));
        const acao = proximaTransicao(registro.tipo, registro.estado, planoAprovado);
        const regras = registro.tipo === "NAO_CONFORMIDADE" ? undefined : REGRAS[registro.tipo];
        const schema = acao && regras?.schemas[acao];

        if (!acao || !regras || !schema) {
            return { acao, semAprovador: false, guarda: [], campos: [] };
        }

        const semAprovador = acao === "SUBMETER" && !(await atribuicaoRepository.existeAprovador(prisma, registroId));
        const guarda =
            acao === "SUBMETER" && registro.tipo === "INVESTIGACAO"
                ? avaliarSubmissaoInvestigacao(await carregarDadosSubmissao(prisma, registroId)).filter(
                      (item) => !item.atendido,
                  )
                : [];
        const resultado = schema.safeParse(await regras.buscar(prisma, registroId));

        return { acao, semAprovador, guarda, campos: resultado.success ? [] : resultado.error.issues };
    },
};
