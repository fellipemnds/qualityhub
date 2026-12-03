// Um dia de calendário da API ("AAAA-MM-DD", TRD §6) na tela, "DD/MM/AAAA". Sem o Date: ele leria o dia em UTC e, no
// fuso de São Paulo, mostraria a véspera
export function diaNaTela(dia: string | null | undefined): string {
    if (!dia) {
        return "—";
    }
    const [ano, mes, diaDoMes] = dia.split("-");
    return `${diaDoMes}/${mes}/${ano}`;
}
