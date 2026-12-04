// Um dia de calendário da API ("AAAA-MM-DD", TRD §6) na tela, "DD/MM/AAAA". Sem o Date: ele leria o dia em UTC e, no
// fuso de São Paulo, mostraria a véspera
export function diaNaTela(dia: string | null | undefined): string {
    if (!dia) {
        return "—";
    }
    const [ano, mes, diaDoMes] = dia.split("-");
    return `${diaDoMes}/${mes}/${ano}`;
}

// Hoje no fuso de São Paulo, como "AAAA-MM-DD": o dia que a API compara (B11). O en-CA escreve a data nessa ordem
export function hojeEmSaoPaulo(agora = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

// O dia antes de hoje em São Paulo, para o atalho "Ontem" das datas. A conta é no dia já em texto, em UTC, onde todo
// dia tem 24 horas
export function ontemEmSaoPaulo(agora = new Date()): string {
    return new Date(Date.parse(hojeEmSaoPaulo(agora)) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
