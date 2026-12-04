// A situação do prazo de uma pendência (esquema-backend §4.4, fluxo F3): vencido quando o dia dele já passou, vencendo
// do dia de hoje até 7 dias à frente. Comparação por dia, não por instante (TRD §6, B11): o prazo é um @db.Date (o dia
// em UTC), e o hoje vem do hojeEmSaoPaulo
export const SituacaoDoPrazo = { VENCIDO: "VENCIDO", VENCENDO: "VENCENDO", EM_DIA: "EM_DIA" } as const;

export type SituacaoDoPrazo = (typeof SituacaoDoPrazo)[keyof typeof SituacaoDoPrazo];

const DIAS_PARA_VENCENDO = 7;
const UM_DIA_MS = 24 * 60 * 60 * 1000;

export function situacaoDoPrazo(prazo: Date | null, hoje: string): SituacaoDoPrazo | null {
    if (prazo === null) return null;

    const dias = (Date.parse(prazo.toISOString().slice(0, 10)) - Date.parse(hoje)) / UM_DIA_MS;
    if (dias < 0) return SituacaoDoPrazo.VENCIDO;
    return dias <= DIAS_PARA_VENCENDO ? SituacaoDoPrazo.VENCENDO : SituacaoDoPrazo.EM_DIA;
}
