import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { Fragment, type ReactNode, useRef, useState } from "react";
import type { BuscarPorIdInvestigacao200 } from "@/api/gerado";
import { TextoComLinks } from "@/components/texto-com-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTelaPequena } from "@/lib/tela";
import { cn } from "@/lib/utils";
import {
    CATEGORIAS,
    causasNumeradas,
    corpoDaA3,
    type EstadoDaEtapa,
    estadoDasHipoteses,
    estadoDoCheck,
    etapasDaA3,
    PORQUES,
    type TelaDaA3,
    telaDaA3,
} from "./a3";
import { CheckDeEfetividade } from "./check-de-efetividade";
import { Hipoteses } from "./hipoteses";

type Corpo = ReturnType<typeof corpoDaA3>;

// O que cada etapa é, numa frase (ui-ux.md §7.5, regra 2): no lugar do rótulo, que repetiria o título
const FRASE: Record<string, string> = {
    percepcaoInicial: "O que se viu primeiro, do jeito que chegou.",
    descricao: "O que aconteceu: onde, quando e quanto.",
    realProblema: "O problema de fato, separado do sintoma. Pelo menos 20 caracteres.",
    ishikawa: "As causas possíveis em cada categoria. O número de cada causa é o que a hipótese cita.",
    hipoteses:
        "O que pode ter provocado o problema, cada uma ligada a uma causa do Ishikawa e com o teste que a confirma. Fica salva na hora; para enviar, todas classificadas e ao menos uma causa direta.",
    causaDireta: "O que provocou o problema. Pelo menos 20 caracteres.",
    porques: "Da causa direta até a causa raiz, um porquê por vez.",
    causaRaiz: "A origem que, corrigida, impede a volta do problema. Pelo menos 20 caracteres.",
};

const ORDINAIS = Array.from({ length: PORQUES }, (_, n) => `${n + 1}º porquê`);

const SIMBOLO: Record<EstadoDaEtapa, { sinal: string; nome: string }> = {
    cheia: { sinal: "✓", nome: "preenchida" },
    parcial: { sinal: "◐", nome: "parcial" },
    vazia: { sinal: "○", nome: "vazia" },
};

// A A3 numa página (fluxo-app.md J4, ui-ux.md §7.5; no celular de quem preenche, uma etapa por tela, C-7): o índice
// com o estado de cada etapa, fixo ao rolar no computador, e uma seção por etapa. Quem não edita lê a mesma página.
// Depois da causa raiz, as contramedidas (o cartão das ações) e o Check de efetividade, que só resume
export function FormularioA3({
    investigacao,
    edita,
    aoMudar,
    contramedidas,
    idDoFormulario,
}: {
    investigacao: BuscarPorIdInvestigacao200;
    edita: boolean;
    aoMudar: (corpo: Corpo) => void;
    // O formulário da página (o Salvar da capa): o Salvar e próxima das etapas no celular o envia
    idDoFormulario: string;
    // O cartão das ações da investigação, na sequência depois da causa raiz (516:71890)
    contramedidas: ReactNode;
}) {
    const [tela, setTela] = useState(() => telaDaA3(investigacao));
    // As anotações da investigação básica aparecem enquanto existirem quando a página abre: apagar o texto não some
    // com o campo no meio da edição
    const [temAnotacoes] = useState(() => tela.textoLivre.trim() !== "");
    const etapas = etapasDaA3(tela, {
        contramedidas: investigacao.acoesCorretivas.length,
        hipoteses: estadoDasHipoteses(investigacao.hipoteses),
        check: estadoDoCheck(investigacao.acoesCorretivas),
    });
    const completas = etapas.filter((e) => e.estado === "cheia").length;
    // No celular, quem preenche vê uma etapa por tela (null: o índice); quem só lê, a página corrida (C-7, 7.2)
    const emEtapas = useTelaPequena() && edita;
    const [atual, setAtual] = useState<number | null>(null);
    function irPara(etapa: number | null) {
        setAtual(etapa);
        // Leva ao começo das etapas, não ao topo da página: em cima ficam a capa, as atribuições e o Sobre a NC
        requestAnimationFrame(() => document.getElementById("a3-etapas")?.scrollIntoView({ block: "start" }));
    }

    function mudar(parte: Partial<TelaDaA3>) {
        const nova = { ...tela, ...parte };
        setTela(nova);
        aoMudar(corpoDaA3(nova));
    }

    const textoLongo = (id: "percepcaoInicial" | "descricao" | "realProblema" | "causaDireta" | "causaRaiz") =>
        edita ? (
            <Textarea
                id={`a3-campo-${id}`}
                aria-labelledby={`a3-${id}-titulo`}
                aria-describedby={`a3-${id}-frase`}
                rows={3}
                value={tela[id]}
                onChange={(e) => mudar({ [id]: e.target.value })}
            />
        ) : (
            <Leitura texto={tela[id]} />
        );

    // Uma seção por etapa, na ordem do índice: no celular de quem preenche, uma por tela (C-7); no resto, todas
    const secoes: Record<string, ReactNode> = {
        percepcaoInicial: (
            <Secao id="percepcaoInicial" titulo="Percepção inicial">
                {textoLongo("percepcaoInicial")}
            </Secao>
        ),
        descricao: (
            <Secao id="descricao" titulo="Descrição">
                {textoLongo("descricao")}
            </Secao>
        ),
        realProblema: (
            <Secao id="realProblema" titulo="Real problema">
                {textoLongo("realProblema")}
            </Secao>
        ),
        ishikawa: (
            <Secao id="ishikawa" titulo="Ishikawa">
                <Ishikawa tela={tela} edita={edita} aoMudar={(ishikawa) => mudar({ ishikawa })} />
            </Secao>
        ),
        hipoteses: (
            <Secao id="hipoteses" titulo="Hipóteses">
                <Hipoteses
                    investigacaoId={investigacao.id}
                    hipoteses={investigacao.hipoteses}
                    causas={causasNumeradas(tela)}
                    edita={edita}
                />
            </Secao>
        ),
        causaDireta: (
            <Secao id="causaDireta" titulo="Causa direta">
                {textoLongo("causaDireta")}
            </Secao>
        ),
        porques: (
            <Secao id="porques" titulo="5 porquês">
                <ol className="flex flex-col gap-2">
                    {ORDINAIS.map((ordinal, n) => (
                        <li key={ordinal} className="flex items-center gap-3">
                            <span className="w-16 shrink-0 text-sm text-muted-foreground tabular-nums">{ordinal}</span>
                            {edita ? (
                                <Input
                                    aria-label={ordinal}
                                    value={tela.porques[n]}
                                    onChange={(e) =>
                                        mudar({
                                            porques: tela.porques.map((p, i) => (i === n ? e.target.value : p)),
                                        })
                                    }
                                />
                            ) : (
                                <Leitura texto={tela.porques[n] ?? ""} />
                            )}
                        </li>
                    ))}
                </ol>
            </Secao>
        ),
        causaRaiz: (
            <Secao id="causaRaiz" titulo="Causa raiz">
                {textoLongo("causaRaiz")}
            </Secao>
        ),
        contramedidas,
        check: <CheckDeEfetividade acoes={investigacao.acoesCorretivas} className={CARTAO} />,
    };

    const anotacoes = temAnotacoes && (
        <section id="a3-textoLivre" className={CARTAO}>
            <h2 id="a3-textoLivre-titulo" className="text-lg font-semibold">
                Anotações
            </h2>
            <p id="a3-textoLivre-frase" className="text-sm text-muted-foreground">
                O texto livre de antes das seções. Passe o que servir para as etapas acima.
            </p>
            {edita ? (
                <Textarea
                    aria-labelledby="a3-textoLivre-titulo"
                    aria-describedby="a3-textoLivre-frase"
                    rows={4}
                    value={tela.textoLivre}
                    onChange={(e) => mudar({ textoLivre: e.target.value })}
                />
            ) : (
                <Leitura texto={tela.textoLivre} />
            )}
        </section>
    );

    if (emEtapas) {
        return (
            <EtapasNoCelular
                etapas={etapas}
                completas={completas}
                atual={atual}
                irPara={irPara}
                idDoFormulario={idDoFormulario}
                anotacoes={anotacoes}
                secoes={secoes}
            />
        );
    }

    return (
        <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
            <nav aria-label="Índice da A3" className="lg:sticky lg:top-6 lg:self-start">
                <p className="text-sm text-muted-foreground">
                    {completas} de {etapas.length} etapas completas
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full bg-foreground" style={{ width: `${(completas / etapas.length) * 100}%` }} />
                </div>
                <ol className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 lg:flex-col">
                    {etapas.map((etapa) => (
                        <li key={etapa.id}>
                            <a
                                href={etapa.id === "contramedidas" ? "#titulo-acoes" : `#a3-${etapa.id}`}
                                className="flex items-center gap-2 text-sm hover:underline"
                            >
                                <span aria-hidden className="w-4 text-center">
                                    {SIMBOLO[etapa.estado].sinal}
                                </span>
                                {etapa.nome}
                                <span className="sr-only">, {SIMBOLO[etapa.estado].nome}</span>
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>

            <div className="flex min-w-0 flex-col gap-6">
                {etapas.slice(0, 8).map((etapa) => (
                    <Fragment key={etapa.id}>{secoes[etapa.id]}</Fragment>
                ))}
                {anotacoes}
                {secoes.contramedidas}
                {secoes.check}
            </div>
        </div>
    );
}

type Etapa = ReturnType<typeof etapasDaA3>[number];

// A A3 no celular de quem preenche (ui-ux.md §7.5, decisão (i); C-7, 7.1): a entrada é o índice das 10 etapas, com o
// medidor em segmentos; cada etapa numa tela, com a seta para o índice, "Etapa 4 de 10", a barra com o ponto na atual,
// e no rodapé Anterior e Salvar e próxima (o salvar é o submit do formulário da página, U4). As outras etapas ficam na
// página, escondidas: nada do que foi digitado se perde ao trocar de etapa, salvo ou não
function EtapasNoCelular({
    etapas,
    completas,
    atual,
    irPara,
    idDoFormulario,
    anotacoes,
    secoes,
}: {
    etapas: Etapa[];
    completas: number;
    atual: number | null;
    irPara: (etapa: number | null) => void;
    idDoFormulario: string;
    anotacoes: ReactNode;
    secoes: Record<string, ReactNode>;
}) {
    const ultima = etapas.length - 1;
    const segmentos = (
        <div className="flex gap-1" aria-hidden>
            {etapas.map((etapa, i) => (
                <span key={etapa.id} className="flex flex-1 flex-col items-center gap-1">
                    <span
                        className={cn(
                            "h-1.5 w-full rounded-full",
                            etapa.estado === "cheia" ? "bg-foreground" : "bg-muted",
                        )}
                    />
                    {atual === i && <span className="size-1 rounded-full bg-foreground" />}
                </span>
            ))}
        </div>
    );
    return (
        <div id="a3-etapas" className="flex scroll-mt-4 flex-col gap-4">
            {atual === null ? (
                <nav aria-label="Etapas da A3" className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                        {completas} de {etapas.length} etapas completas
                    </p>
                    {segmentos}
                    <ol className="flex flex-col divide-y rounded-xl border bg-card">
                        {etapas.map((etapa, i) => (
                            <li key={etapa.id}>
                                <button
                                    type="button"
                                    className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring"
                                    onClick={() => irPara(i)}
                                >
                                    <span aria-hidden className="w-4 text-center">
                                        {SIMBOLO[etapa.estado].sinal}
                                    </span>
                                    <span className="flex-1">
                                        {etapa.nome}
                                        <span className="sr-only">, {SIMBOLO[etapa.estado].nome}</span>
                                    </span>
                                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                                </button>
                            </li>
                        ))}
                    </ol>
                    {anotacoes}
                </nav>
            ) : (
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => irPara(null)}>
                            <ChevronLeft aria-hidden />
                            Etapas
                        </Button>
                        <p className="text-sm text-muted-foreground" aria-live="polite">
                            Etapa {atual + 1} de {etapas.length}
                        </p>
                    </div>
                    {segmentos}
                </div>
            )}

            {etapas.map((etapa, i) => (
                <div key={etapa.id} hidden={atual !== i}>
                    {secoes[etapa.id]}
                </div>
            ))}

            {atual !== null && (
                <div className="flex justify-between gap-2">
                    <Button type="button" variant="outline" disabled={atual === 0} onClick={() => irPara(atual - 1)}>
                        Anterior
                    </Button>
                    {atual < ultima ? (
                        // O submit do formulário da página salva; o clique já vai para a próxima, com o que foi digitado
                        <Button type="submit" form={idDoFormulario} onClick={() => irPara(atual + 1)}>
                            Salvar e próxima
                        </Button>
                    ) : (
                        <Button type="button" onClick={() => irPara(null)}>
                            Voltar às etapas
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}

// Cada etapa é um cartão (516:71890)
const CARTAO = "flex scroll-mt-6 flex-col gap-2 rounded-xl border bg-card p-5 sm:p-6";

function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
    return (
        <section id={`a3-${id}`} className={CARTAO}>
            <h2 id={`a3-${id}-titulo`} className="text-lg font-semibold">
                {titulo}
            </h2>
            <p id={`a3-${id}-frase`} className="text-sm text-muted-foreground">
                {FRASE[id]}
            </p>
            {children}
        </section>
    );
}

function Leitura({ texto }: { texto: string }) {
    return texto.trim() ? (
        <p className="text-sm break-words whitespace-pre-line">
            <TextoComLinks texto={texto} />
        </p>
    ) : (
        <p className="text-sm text-muted-foreground">—</p>
    );
}

// O Ishikawa em seis listas (as 6M), três colunas no computador. O número da causa conta só as preenchidas, na ordem
// das categorias, como causasNumeradas
function Ishikawa({
    tela,
    edita,
    aoMudar,
}: {
    tela: TelaDaA3;
    edita: boolean;
    aoMudar: (ishikawa: TelaDaA3["ishikawa"]) => void;
}) {
    // Uma chave estável por causa: com a posição, tirar a 2ª faria o campo da 3ª perder o que estava sendo digitado
    const proxima = useRef(0);
    const nova = () => proxima.current++;
    const [chaves, setChaves] = useState(() =>
        Object.fromEntries(CATEGORIAS.map(({ id }) => [id, tela.ishikawa[id].map(nova)])),
    );
    let numero = 0;
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIAS.map(({ id, nome }) => {
                const causas = tela.ishikawa[id];
                const trocar = (lista: string[]) => aoMudar({ ...tela.ishikawa, [id]: lista });
                const daCategoria = chaves[id] ?? [];
                return (
                    <fieldset key={id} className="flex min-w-0 flex-col gap-2 rounded-lg border p-3">
                        <legend className="px-1 text-sm font-medium">{nome}</legend>
                        {causas.length === 0 && !edita && <p className="text-sm text-muted-foreground">—</p>}
                        <ol className="flex flex-col gap-2">
                            {daCategoria.map((chave, i) => {
                                const causa = causas[i] ?? "";
                                const n = causa.trim() ? ++numero : null;
                                return (
                                    <li key={chave} className="flex items-center gap-2">
                                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs tabular-nums">
                                            {n ?? "·"}
                                        </span>
                                        {edita ? (
                                            <>
                                                <Input
                                                    aria-label={`Causa em ${nome}`}
                                                    value={causa}
                                                    onChange={(e) =>
                                                        trocar(causas.map((c, j) => (j === i ? e.target.value : c)))
                                                    }
                                                />
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    aria-label={`Tirar a causa ${n ?? ""} de ${nome}`}
                                                    onClick={() => {
                                                        setChaves({
                                                            ...chaves,
                                                            [id]: daCategoria.filter((c) => c !== chave),
                                                        });
                                                        trocar(causas.filter((_, j) => j !== i));
                                                    }}
                                                >
                                                    <X aria-hidden />
                                                </Button>
                                            </>
                                        ) : (
                                            <span className="min-w-0 text-sm break-words">{causa}</span>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                        {edita && (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="w-fit"
                                onClick={() => {
                                    setChaves({ ...chaves, [id]: [...daCategoria, nova()] });
                                    trocar([...causas, ""]);
                                }}
                            >
                                <Plus aria-hidden />
                                Causa
                                <span className="sr-only"> em {nome}</span>
                            </Button>
                        )}
                    </fieldset>
                );
            })}
        </div>
    );
}
