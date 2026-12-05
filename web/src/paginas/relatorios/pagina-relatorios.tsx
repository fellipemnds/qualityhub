import type { ReactNode } from "react";
import { Link } from "react-router";
import { useRelatorioAtrasados, useRelatorioNcsAbertas } from "@/api/gerado";
import { TelaDaConsulta } from "@/components/estado-da-tela";
import { diaNaTela } from "@/lib/datas";
import { GRUPOS } from "@/lib/itens-da-nc";
import { ROTULO } from "@/lib/rotulos";

// Os relatórios em tabela, ainda sem a régua do período nem gráfico: as NCs dos últimos 12 meses (o padrão da API) e as
// atrasadas de hoje. A T-08 completa é a C-5 (docs/specs/c5-relatorios.md)
export function Relatorios() {
    return (
        <section aria-labelledby="titulo-relatorios" className="flex flex-col gap-8">
            <div>
                <h1 id="titulo-relatorios" className="text-2xl font-semibold">
                    Relatórios
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    As NCs detectadas nos últimos 12 meses e o que está atrasado hoje. O rascunho e as canceladas não
                    entram.
                </p>
            </div>
            <NcsAbertas />
            <Atrasados />
        </section>
    );
}

function Tabela({ titulo, cabecalho, children }: { titulo: string; cabecalho: string[]; children: ReactNode }) {
    return (
        <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
                <caption className="sr-only">{titulo}</caption>
                <thead className="bg-muted/50 text-left text-muted-foreground">
                    <tr>
                        {cabecalho.map((coluna, i) => (
                            <th
                                key={coluna}
                                scope="col"
                                className={i === 0 ? "px-4 py-2 font-medium" : "px-4 py-2 text-right font-medium"}
                            >
                                {coluna}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y">{children}</tbody>
            </table>
        </div>
    );
}

function NcsAbertas() {
    const consulta = useRelatorioNcsAbertas();
    return (
        <section aria-labelledby="titulo-abertas" className="flex flex-col gap-3">
            <h2 id="titulo-abertas" className="text-lg font-semibold">
                NCs abertas no período
            </h2>
            <TelaDaConsulta consulta={consulta}>
                {({ data }) =>
                    data.total === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Nenhuma NC detectada de {diaNaTela(data.periodo.de)} a {diaNaTela(data.periodo.ate)}.
                        </p>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            <Tabela titulo={`${data.total} NCs abertas, por setor`} cabecalho={["Setor", "NCs"]}>
                                {data.porSetor.map((linha) => (
                                    <tr key={linha.setorId ?? "sem"}>
                                        <th scope="row" className="px-4 py-2 text-left font-normal">
                                            {linha.setor ?? "Sem setor"}
                                        </th>
                                        <td className="px-4 py-2 text-right tabular-nums">{linha.quantidade}</td>
                                    </tr>
                                ))}
                            </Tabela>
                            <Tabela titulo={`${data.total} NCs abertas, por origem`} cabecalho={["Origem", "NCs"]}>
                                {data.porOrigem.map((linha) => (
                                    <tr key={linha.origem ?? "sem"}>
                                        <th scope="row" className="px-4 py-2 text-left font-normal">
                                            {linha.origem ? ROTULO.origem[linha.origem] : "Sem origem"}
                                        </th>
                                        <td className="px-4 py-2 text-right tabular-nums">{linha.quantidade}</td>
                                    </tr>
                                ))}
                            </Tabela>
                            <p className="text-sm text-muted-foreground md:col-span-2">
                                Total: {data.total}, detectadas de {diaNaTela(data.periodo.de)} a{" "}
                                {diaNaTela(data.periodo.ate)}. No período anterior: {data.anterior.total}.
                            </p>
                        </div>
                    )
                }
            </TelaDaConsulta>
        </section>
    );
}

const caminho = (tipo: string, id: string) => `${GRUPOS.find((g) => g.tipo === tipo)?.caminho ?? "/ncs"}/${id}`;

function Atrasados() {
    const consulta = useRelatorioAtrasados();
    return (
        <section aria-labelledby="titulo-atrasados" className="flex flex-col gap-3">
            <h2 id="titulo-atrasados" className="text-lg font-semibold">
                Ações e verificações atrasadas
            </h2>
            <TelaDaConsulta consulta={consulta}>
                {({ data }) =>
                    data.itens.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nada atrasado.</p>
                    ) : (
                        <>
                            <Tabela
                                titulo="Ações e verificações atrasadas, a mais atrasada primeiro"
                                cabecalho={["Item", "NC", "Prazo", "Atraso", "Com quem"]}
                            >
                                {data.itens.map((item) => (
                                    <tr key={item.registro.id}>
                                        <th scope="row" className="px-4 py-2 text-left font-normal whitespace-nowrap">
                                            <Link
                                                className="underline"
                                                to={caminho(item.registro.tipo, item.registro.id)}
                                            >
                                                {item.registro.codigo ?? ROTULO.tipo[item.registro.tipo]}
                                            </Link>
                                        </th>
                                        <td className="px-4 py-2 text-right whitespace-nowrap">
                                            <Link className="underline" to={`/ncs/${item.nc.id}`}>
                                                {item.nc.codigo}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-2 text-right tabular-nums">{diaNaTela(item.prazo)}</td>
                                        <td className="px-4 py-2 text-right tabular-nums text-destructive">
                                            {item.diasDeAtraso === 1 ? "1 dia" : `${item.diasDeAtraso} dias`}
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            {item.responsaveis.map((p) => p.nome).join(", ") || "—"}
                                        </td>
                                    </tr>
                                ))}
                            </Tabela>
                            {data.cortada && (
                                <p className="text-sm text-muted-foreground">Mostrando os 200 mais atrasados.</p>
                            )}
                        </>
                    )
                }
            </TelaDaConsulta>
        </section>
    );
}
