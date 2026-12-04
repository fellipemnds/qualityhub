import type {
    ContarNCEstado,
    ContarNCEtapa,
    ContarNCOrigem,
    ContarNCParams,
    ContarNCPorEtapaParams,
    ListarNCParams,
} from "@/api/gerado";
import { daquiADiasEmSaoPaulo } from "@/lib/datas";

// Os filtros da T-04 (ui-ux.md §7.2): as visões são abas; o resto, pílulas. O vazio ("") é "sem filtro"
export type Visao = "todas" | "minhas" | "vencidas";

// O período da detecção em atalhos, contados para trás a partir de hoje
export const PERIODOS = {
    "7": "Últimos 7 dias",
    "30": "Últimos 30 dias",
    "90": "Últimos 90 dias",
    "365": "Últimos 12 meses",
} as const;
export type Periodo = keyof typeof PERIODOS;

export type Filtros = {
    busca: string;
    setorId: string;
    semAprovador: boolean;
    estado: ContarNCEstado | "";
    etapa: ContarNCEtapa | "";
    origem: ContarNCOrigem | "";
    periodo: Periodo | "";
};

export const SEM_FILTRO: Filtros = {
    busca: "",
    setorId: "",
    semAprovador: false,
    estado: "",
    etapa: "",
    origem: "",
    periodo: "",
};

// Os filtros, os mesmos no GET /nc e no GET /nc/contagens; o filtro vazio não vai
export function semVisao(filtros: Filtros, agora = new Date()): ContarNCParams {
    return {
        busca: filtros.busca || undefined,
        setorId: filtros.setorId ? Number(filtros.setorId) : undefined,
        semAprovador: filtros.semAprovador ? "true" : undefined,
        estado: filtros.estado || undefined,
        etapa: filtros.etapa || undefined,
        origem: filtros.origem || undefined,
        de: filtros.periodo ? daquiADiasEmSaoPaulo(-Number(filtros.periodo), agora) : undefined,
    };
}

// Os filtros com a visão (o minhas ou o vencido): o GET /nc/contagens-por-etapa, e o GET /nc com a página
export function comVisao(visao: Visao, filtros: Filtros, agora = new Date()): ContarNCPorEtapaParams {
    return {
        ...semVisao(filtros, agora),
        minhas: visao === "minhas" ? "true" : undefined,
        vencido: visao === "vencidas" ? "true" : undefined,
    };
}

// O que vai para o GET /nc, sem o cursor
export function parametros(visao: Visao, filtros: Filtros, porPagina: number, agora = new Date()): ListarNCParams {
    return { ...comVisao(visao, filtros, agora), limit: porPagina };
}

// Algum filtro ligado: a lista vazia diz "tire um filtro", não "nenhuma NC registrada"
export function filtrado(filtros: Filtros): boolean {
    return Object.entries(filtros).some(([chave, valor]) => valor !== SEM_FILTRO[chave as keyof Filtros]);
}

// Quantos dos filtros do "Mais filtros" estão ligados (a pílula mostra o número)
export function maisFiltrosLigados(filtros: Filtros): number {
    return [filtros.origem !== "", filtros.periodo !== "", filtros.semAprovador].filter(Boolean).length;
}
