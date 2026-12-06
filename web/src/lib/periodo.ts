// A régua do período dos relatórios (ui-ux.md §7.12, spec C-5 §1): os atalhos, o período de cada um e os meses do trilho.
// As contas são em dias de calendário ("AAAA-MM-DD"), em UTC, onde todo dia tem 24 horas

export type Periodo = { de: string; ate: string };

export const ATALHOS = [
    { atalho: "MES", curto: "Mês", computador: "Mês", longo: "Este mês", frase: "neste mês" },
    { atalho: "3M", curto: "3M", computador: "3 meses", longo: "Últimos 3 meses", frase: "nos últimos 3 meses" },
    { atalho: "6M", curto: "6M", computador: "6 meses", longo: "Últimos 6 meses", frase: "nos últimos 6 meses" },
    { atalho: "12M", curto: "12M", computador: "12 meses", longo: "Últimos 12 meses", frase: "nos últimos 12 meses" },
    { atalho: "ANO", curto: "Ano", computador: "Ano", longo: "Este ano", frase: "neste ano" },
    { atalho: "TUDO", curto: "Tudo", computador: "Tudo", longo: "Tudo", frase: "em todo o histórico" },
] as const;

export type Atalho = (typeof ATALHOS)[number]["atalho"];

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// O primeiro dia de um recorte de N meses até o dia: o seguinte ao mesmo dia N meses antes (o mês mais curto encosta no
// último dia dele)
function comecoDeMeses(dia: string, meses: number) {
    const [ano, mes, diaDoMes] = dia.split("-").map(Number) as [number, number, number];
    const ultimoDoMes = new Date(Date.UTC(ano, mes - 1 - meses + 1, 0)).getUTCDate();
    const mesmoDia = Date.UTC(ano, mes - 1 - meses, Math.min(diaDoMes, ultimoDoMes));
    return new Date(mesmoDia + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function periodoDoAtalho(atalho: Atalho, hoje: string, inicioDoHistorico: string | null): Periodo {
    const de = {
        MES: () => `${hoje.slice(0, 8)}01`,
        "3M": () => comecoDeMeses(hoje, 3),
        "6M": () => comecoDeMeses(hoje, 6),
        "12M": () => comecoDeMeses(hoje, 12),
        ANO: () => `${hoje.slice(0, 5)}01-01`,
        TUDO: () => inicioDoHistorico ?? hoje,
    }[atalho]();
    return { de, ate: hoje };
}

// Os 24 meses do trilho, até o de hoje, com os que o período toca
export function mesesDaRegua(hoje: string, periodo: Periodo) {
    const [ano, mes] = hoje.split("-").map(Number) as [number, number];
    return Array.from({ length: 24 }, (_, i) => {
        const data = new Date(Date.UTC(ano, mes - 24 + i, 1));
        const mesDoTrilho = data.toISOString().slice(0, 7);
        return {
            mes: mesDoTrilho,
            rotulo: MESES[data.getUTCMonth()] as string,
            noPeriodo: periodo.de.slice(0, 7) <= mesDoTrilho && mesDoTrilho <= periodo.ate.slice(0, 7),
        };
    });
}
