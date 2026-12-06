import { meiaNoiteUtc } from "../../compartilhado/datas/dia-de-calendario.js";
import { ValidacaoError } from "../../compartilhado/errors/errors.js";

// Um recorte de dias de calendário ("AAAA-MM-DD"), as duas pontas incluídas (spec C-5 §1)
export type Periodo = { de: string; ate: string };

const DIA_EM_MS = 24 * 60 * 60 * 1000;

const somarDias = (dia: string, dias: number) =>
    new Date(meiaNoiteUtc(dia).getTime() + dias * DIA_EM_MS).toISOString().slice(0, 10);

export const diasDoPeriodo = ({ de, ate }: Periodo) =>
    Math.round((meiaNoiteUtc(ate).getTime() - meiaNoiteUtc(de).getTime()) / DIA_EM_MS) + 1;

// O começo de um recorte de N anos até o dia: o dia seguinte ao mesmo dia N anos antes (o 29/02 vira 28/02)
function comecoDeAnos(dia: string, anos: number) {
    const [ano, mes, diaDoMes] = dia.split("-");
    const eh29DeFevereiro = mes === "02" && diaDoMes === "29";

    return somarDias(`${Number(ano) - anos}-${mes}-${eh29DeFevereiro ? "28" : diaDoMes}`, 1);
}

// Os últimos 12 meses até hoje
export const periodoPadrao = (hoje: string): Periodo => ({ de: comecoDeAnos(hoje, 1), ate: hoje });

// O período anterior: o mesmo número de dias, terminando na véspera do começo
export function periodoAnterior(periodo: Periodo): Periodo {
    const ate = somarDias(periodo.de, -1);

    return { de: somarDias(ate, 1 - diasDoPeriodo(periodo)), ate };
}

// O período pedido, com os buracos preenchidos: sem o de, os 12 meses até o ate; sem o ate, até hoje
export function resolverPeriodo(pedido: Partial<Periodo>, hoje: string): Periodo {
    const ate = pedido.ate ?? hoje;
    const periodo = { de: pedido.de ?? periodoPadrao(ate).de, ate };

    if (periodo.de > periodo.ate) {
        throw new ValidacaoError("O começo do período não pode ser depois do fim.");
    }
    // O teto evita a consulta sem fim (spec C-5 §1)
    if (periodo.de < comecoDeAnos(ate, 10)) {
        throw new ValidacaoError("O período pode ter no máximo 10 anos.");
    }
    return periodo;
}
