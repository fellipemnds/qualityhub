// A A3 da investigação (fluxo-app.md J4, ui-ux.md §7.5) guardada no `conteudo`, um objeto livre no backend (plano da
// entrega, decisão 6: sem migration, a forma validada só aqui). As causas do Ishikawa são numeradas na ordem das
// categorias: é o número que a hipótese cita (T21)

export const CATEGORIAS = [
    { id: "metodo", nome: "Método" },
    { id: "maquina", nome: "Máquina" },
    { id: "material", nome: "Material" },
    { id: "maoDeObra", nome: "Mão de obra" },
    { id: "meioAmbiente", nome: "Meio ambiente" },
    { id: "medicao", nome: "Medição" },
] as const;

export const PORQUES = 5;

// O que a tela guarda da A3: os textos como texto e as listas como listas (o Ishikawa por categoria, os porquês)
export type TelaDaA3 = {
    percepcaoInicial: string;
    descricao: string;
    realProblema: string;
    ishikawa: Record<(typeof CATEGORIAS)[number]["id"], string[]>;
    porques: string[];
    causaDireta: string;
    causaRaiz: string;
    // O texto livre da investigação básica (T18): aparece como "Anotações" enquanto tiver algo, para não se perder
    textoLivre: string;
};

type Investigacao = {
    realProblema: string | null;
    conteudo: { [chave: string]: unknown } | null;
    causaDireta: string | null;
    causaRaiz: string | null;
};

const texto = (v: unknown) => (typeof v === "string" ? v : "");
const lista = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function telaDaA3(i: Investigacao): TelaDaA3 {
    const c = i.conteudo ?? {};
    const ishikawa = (c.ishikawa ?? {}) as Record<string, unknown>;
    const porques = lista(c.porques);
    return {
        percepcaoInicial: texto(c.percepcaoInicial),
        descricao: texto(c.descricao),
        realProblema: i.realProblema ?? "",
        ishikawa: Object.fromEntries(CATEGORIAS.map(({ id }) => [id, lista(ishikawa[id])])) as TelaDaA3["ishikawa"],
        porques: Array.from({ length: PORQUES }, (_, n) => porques[n] ?? ""),
        causaDireta: i.causaDireta ?? "",
        causaRaiz: i.causaRaiz ?? "",
        textoLivre: texto(c.textoLivre),
    };
}

// O conteudo que vai para a API: sem as causas vazias do Ishikawa; os porquês na posição, para o 3º continuar o 3º
export function conteudoDaA3(a: TelaDaA3) {
    const t = (v: string) => v.trim();
    return {
        percepcaoInicial: t(a.percepcaoInicial),
        descricao: t(a.descricao),
        ishikawa: Object.fromEntries(CATEGORIAS.map(({ id }) => [id, a.ishikawa[id].map(t).filter(Boolean)])),
        porques: a.porques.map(t),
        ...(t(a.textoLivre) ? { textoLivre: t(a.textoLivre) } : {}),
    };
}

// As causas numeradas de 1 em diante, na ordem das categorias e, dentro delas, na ordem da lista (as vazias não contam)
export function causasNumeradas(a: TelaDaA3) {
    let n = 0;
    return CATEGORIAS.flatMap(({ id, nome }) =>
        a.ishikawa[id].filter((c) => c.trim()).map((causa) => ({ numero: ++n, categoria: nome, causa: causa.trim() })),
    );
}

export type EstadoDaEtapa = "cheia" | "parcial" | "vazia";

// Cheia como o envio da investigação pede (avaliarSubmissaoInvestigacao, M6): toda hipótese completa e ao menos uma
// causa direta
export function estadoDasHipoteses(
    hipoteses: {
        descricao: string | null;
        numeroIshikawa: number | null;
        comoVerificar: string | null;
        classificacao: string | null;
    }[],
): EstadoDaEtapa {
    if (hipoteses.length === 0) return "vazia";
    const completas = hipoteses.every(
        (h) => h.descricao?.trim() && h.numeroIshikawa !== null && h.comoVerificar?.trim() && h.classificacao,
    );
    return completas && hipoteses.some((h) => h.classificacao === "CAUSA_DIRETA") ? "cheia" : "parcial";
}

// As etapas do índice, na ordem do A3 (J4). Os textos com mínimo (o real problema e as causas, 20 caracteres, como o
// backend pede para enviar) ficam parciais abaixo dele; os porquês, parciais até os cinco. O Ishikawa conta cheio com
// uma causa, sem exigir as seis categorias (Matthew, 2026-12-04). shortcut: sem o Check de efetividade, volta com a C2
export function etapasDaA3(
    a: TelaDaA3,
    { contramedidas, hipoteses }: { contramedidas: number; hipoteses: EstadoDaEtapa },
): { id: string; nome: string; estado: EstadoDaEtapa }[] {
    const comMinimo = (v: string, minimo: number): EstadoDaEtapa =>
        !v.trim() ? "vazia" : v.trim().length >= minimo ? "cheia" : "parcial";
    const preenchidos = a.porques.filter((p) => p.trim()).length;
    return [
        { id: "percepcaoInicial", nome: "Percepção inicial", estado: comMinimo(a.percepcaoInicial, 1) },
        { id: "descricao", nome: "Descrição", estado: comMinimo(a.descricao, 1) },
        { id: "realProblema", nome: "Real problema", estado: comMinimo(a.realProblema, 20) },
        { id: "ishikawa", nome: "Ishikawa", estado: causasNumeradas(a).length > 0 ? "cheia" : "vazia" },
        { id: "hipoteses", nome: "Hipóteses", estado: hipoteses },
        { id: "causaDireta", nome: "Causa direta", estado: comMinimo(a.causaDireta, 20) },
        {
            id: "porques",
            nome: "5 porquês",
            estado: preenchidos === 0 ? "vazia" : preenchidos === PORQUES ? "cheia" : "parcial",
        },
        { id: "causaRaiz", nome: "Causa raiz", estado: comMinimo(a.causaRaiz, 20) },
        { id: "contramedidas", nome: "Contramedidas", estado: contramedidas > 0 ? "cheia" : "vazia" },
    ];
}

// O PATCH da investigação a partir da tela: o método é um só (A3 SPS, decisão da analista) e vai sempre; o real
// problema vazio fica de fora (obrigatório), as causas vazias vão como null
export function corpoDaA3(a: TelaDaA3) {
    const t = (v: string) => v.trim();
    return {
        realProblema: t(a.realProblema) || undefined,
        metodo: "A3_SPS" as const,
        conteudo: conteudoDaA3(a),
        causaDireta: t(a.causaDireta) || null,
        causaRaiz: t(a.causaRaiz) || null,
    };
}
