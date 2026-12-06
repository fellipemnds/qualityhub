import type {
    ContarNCEstado,
    ContarNCEtapa,
    ContarNCOrigem,
    ContarNCParams,
    ContarNCPorEtapaParams,
    ListarNCParams,
} from "@/api/gerado";
import { daquiADiasEmSaoPaulo } from "@/lib/datas";
import { ROTULO } from "@/lib/rotulos";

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
    // O recorte de um relatório (C-5 5.4): as detectadas entre os dois dias, publicadas e não canceladas
    recorte: { de: string; ate: string } | null;
};

export const SEM_FILTRO: Filtros = {
    busca: "",
    setorId: "",
    semAprovador: false,
    estado: "",
    etapa: "",
    origem: "",
    periodo: "",
    recorte: null,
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
        de:
            filtros.recorte?.de ??
            (filtros.periodo ? daquiADiasEmSaoPaulo(-Number(filtros.periodo), agora) : undefined),
        ate: filtros.recorte?.ate,
        publicada: filtros.recorte ? "true" : undefined,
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

const DIA = /^\d{4}-\d{2}-\d{2}$/;

// Os filtros que um link traz (o dos relatórios, C-5 5.4): o recorte só com as duas pontas; o que não se conhece fica fora
export function filtrosDaUrl(busca: URLSearchParams): Filtros {
    const de = busca.get("de") ?? "";
    const ate = busca.get("ate") ?? "";
    const setorId = busca.get("setorId") ?? "";
    const origem = busca.get("origem") ?? "";
    return {
        ...SEM_FILTRO,
        setorId: /^\d+$/.test(setorId) ? setorId : "",
        origem: origem in ROTULO.origem ? (origem as ContarNCOrigem) : "",
        recorte: DIA.test(de) && DIA.test(ate) ? { de, ate } : null,
    };
}

// O link da lista com o recorte de um relatório, e o setor ou a origem de uma linha dele
export function linkDaLista(
    recorte: { de: string; ate: string },
    extra: { setorId?: number; origem?: ContarNCOrigem } = {},
): string {
    const busca = new URLSearchParams({ de: recorte.de, ate: recorte.ate });
    if (extra.setorId !== undefined) busca.set("setorId", String(extra.setorId));
    if (extra.origem) busca.set("origem", extra.origem);
    return `/ncs?${busca}`;
}
