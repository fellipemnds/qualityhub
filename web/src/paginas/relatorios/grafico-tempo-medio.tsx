import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RelatorioTempoFechamento200PorMesItem } from "@/api/gerado";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// A linha do tempo médio, mês a mês, sem cor (ui-ux.md §7.12): a classificação vai no traço, cheio na Maior e tracejado
// na Menor. Arquivo próprio para o Recharts entrar só nos relatórios (React.lazy). Os números estão no texto da coluna;
// o gráfico é a forma, e fica fora do leitor de tela e do Tab (sem o accessibilityLayer, que o deixava focável). O ponto
// marca o mês com fechamento (com um mês só, não há linha)
export default function GraficoTempoMedio({ porMes }: { porMes: RelatorioTempoFechamento200PorMesItem[] }) {
    const pontos = porMes.map((m) => ({
        mes: `${MESES[Number(m.mes.slice(5, 7)) - 1]}/${m.mes.slice(2, 4)}`,
        maior: m.porClassificacao.find((c) => c.classificacao === "MAIOR")?.mediaDias ?? null,
        menor: m.porClassificacao.find((c) => c.classificacao === "MENOR")?.mediaDias ?? null,
    }));
    return (
        <div className="h-36 text-foreground" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={pontos} margin={{ top: 4, right: 4, bottom: 0, left: -24 }} accessibilityLayer={false}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={11} interval="preserveStartEnd" />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                    <Tooltip formatter={(valor) => `${valor} dias`} />
                    <Line
                        name="Maior"
                        dataKey="maior"
                        stroke="currentColor"
                        strokeWidth={2}
                        dot={{ r: 2.5, fill: "currentColor" }}
                        connectNulls
                        isAnimationActive={false}
                    />
                    <Line
                        name="Menor"
                        dataKey="menor"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                        dot={{ r: 2.5, fill: "var(--background)" }}
                        connectNulls
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
