import { Plus, X } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import type { BuscarPorIdInvestigacao200 } from "@/api/gerado";
import { TextoComLinks } from "@/components/texto-com-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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

// A A3 numa página (fluxo-app.md J4, ui-ux.md §7.5; no celular empilhada, decisão 7 do plano da entrega): o índice
// com o estado de cada etapa, fixo ao rolar no computador, e uma seção por etapa. Quem não edita lê a mesma página.
// Depois da causa raiz, as contramedidas (o cartão das ações) e o Check de efetividade, que só resume
export function FormularioA3({
    investigacao,
    edita,
    aoMudar,
    contramedidas,
}: {
    investigacao: BuscarPorIdInvestigacao200;
    edita: boolean;
    aoMudar: (corpo: Corpo) => void;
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
                <Secao id="percepcaoInicial" titulo="Percepção inicial">
                    {textoLongo("percepcaoInicial")}
                </Secao>
                <Secao id="descricao" titulo="Descrição">
                    {textoLongo("descricao")}
                </Secao>
                <Secao id="realProblema" titulo="Real problema">
                    {textoLongo("realProblema")}
                </Secao>
                <Secao id="ishikawa" titulo="Ishikawa">
                    <Ishikawa tela={tela} edita={edita} aoMudar={(ishikawa) => mudar({ ishikawa })} />
                </Secao>
                <Secao id="hipoteses" titulo="Hipóteses">
                    <Hipoteses
                        investigacaoId={investigacao.id}
                        hipoteses={investigacao.hipoteses}
                        causas={causasNumeradas(tela)}
                        edita={edita}
                    />
                </Secao>
                <Secao id="causaDireta" titulo="Causa direta">
                    {textoLongo("causaDireta")}
                </Secao>
                <Secao id="porques" titulo="5 porquês">
                    <ol className="flex flex-col gap-2">
                        {ORDINAIS.map((ordinal, n) => (
                            <li key={ordinal} className="flex items-center gap-3">
                                <span className="w-16 shrink-0 text-sm text-muted-foreground tabular-nums">
                                    {ordinal}
                                </span>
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
                <Secao id="causaRaiz" titulo="Causa raiz">
                    {textoLongo("causaRaiz")}
                </Secao>
                {temAnotacoes && (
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
                )}
                {contramedidas}
                <CheckDeEfetividade acoes={investigacao.acoesCorretivas} className={CARTAO} />
            </div>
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
