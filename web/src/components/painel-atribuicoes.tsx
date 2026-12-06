import { useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
    adicionarColaboradores,
    type BuscarPorIdNC200Estado,
    definirAprovador,
    removerColaboradores,
    useListarAtribuicoes,
} from "@/api/gerado";
import { BuscaDePessoa } from "@/components/busca-de-pessoa";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/lib/acao";
import { podeNoPainel } from "@/lib/atribuicoes";
import { nomeDeChamada } from "@/lib/pessoa";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";

// As atribuições do item (fluxo-app.md, T-06 §6): uma pessoa por linha, com o avatar e a função como etiqueta
// ("Responsável" na tela, U1). Quem pode, adiciona e tira responsáveis e define o aprovador; o resto só vê
export function PainelAtribuicoes({
    registroId,
    estado,
    comAprovador = true,
}: {
    registroId: string;
    estado: BuscarPorIdNC200Estado;
    // Falso no item que não passa por aprovação (a Verificação, Q22)
    comAprovador?: boolean;
}) {
    const eu = useEu();
    const cache = useQueryClient();
    // shortcut: as 100 primeiras pessoas, sem o "Carregar mais"; um item não junta tanta gente
    const atribuicoes = useListarAtribuicoes(registroId, { limit: 100 });
    const [aberto, setAberto] = useState<"responsavel" | "aprovador" | null>(null);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);

    // As ações da NC dependem de quem está nela; a lista de NCs mostra os responsáveis, e o checklist, o aprovador
    const recarregar = () =>
        Promise.all([
            cache.invalidateQueries({ queryKey: [`/api/registros/${registroId}/atribuicoes`] }),
            cache.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("/api/nc") }),
            cache.invalidateQueries({ queryKey: ["/api/pendencias"] }),
        ]);
    const { recusa, executar } = useAcao(recarregar);

    const pessoas = atribuicoes.data?.status === 200 ? atribuicoes.data.data.itensDaPagina : [];
    const temFuncao = (funcao: "COLABORADOR" | "APROVADOR") =>
        pessoas.filter((p) => p.funcoes.some((f) => f.funcao === funcao)).map((p) => p.id);
    const responsaveis = temFuncao("COLABORADOR");
    const aprovador = temFuncao("APROVADOR")[0];
    const pode = podeNoPainel(estado, eu?.papeis ?? [], responsaveis.includes(eu?.id ?? ""), comAprovador);

    function pedirRemocao(id: string, nome: string) {
        setConfirmacao({
            titulo: `Tirar ${nome} dos responsáveis?`,
            texto: "A pessoa deixa de poder preencher o item. Dá para adicionar de novo depois.",
            botao: "Tirar",
            fazer: async () => {
                await executar(() => removerColaboradores(registroId, { colaboradores: [id] }));
            },
        });
    }

    return (
        <section aria-labelledby={`atribuicoes-${registroId}`} className="rounded-xl border bg-card p-5 sm:p-6">
            <h2 id={`atribuicoes-${registroId}`} className="text-lg font-semibold">
                Atribuições
            </h2>

            {recusa && (
                <div className="mt-4">
                    <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />
                </div>
            )}

            {atribuicoes.isPending ? (
                <p className="mt-4 text-sm text-muted-foreground">Carregando…</p>
            ) : pessoas.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">Ninguém atribuído.</p>
            ) : (
                <ul className="mt-4 flex flex-col divide-y" aria-label="Pessoas do item">
                    {pessoas.map((pessoa) => {
                        const ehResponsavel = responsaveis.includes(pessoa.id);
                        return (
                            <li key={pessoa.id} className="flex min-w-0 items-center gap-3 py-2.5">
                                <AvatarDaPessoa pessoa={pessoa} />
                                {/* O nome em cima e as etiquetas embaixo: lado a lado, a lateral de 21rem cortava o nome
                                    ("Aprovador Te…"; C-10, 10.3) */}
                                <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                                    <span className="max-w-full truncate text-sm font-medium" title={pessoa.nome}>
                                        {nomeDeChamada(pessoa)}
                                        {pessoa.id === eu?.id && <span className="text-muted-foreground"> (você)</span>}
                                    </span>
                                    <span className="flex flex-wrap gap-1.5">
                                        {!pessoa.ativo && <Etiqueta>Inativa</Etiqueta>}
                                        {pessoa.funcoes.map((f) => (
                                            <Etiqueta key={f.funcao}>{ROTULO.funcao[f.funcao]}</Etiqueta>
                                        ))}
                                    </span>
                                </span>
                                {pode.responsaveis && ehResponsavel && (
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="ghost"
                                        aria-label={`Tirar ${nomeDeChamada(pessoa)} dos responsáveis`}
                                        onClick={() => pedirRemocao(pessoa.id, nomeDeChamada(pessoa))}
                                    >
                                        <X aria-hidden="true" />
                                    </Button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            {(pode.responsaveis || pode.aprovador) && (
                <div className="-ml-2.5 mt-2 flex flex-wrap gap-x-2">
                    {pode.responsaveis && (
                        <Button
                            type="button"
                            variant="ghost"
                            aria-expanded={aberto === "responsavel"}
                            onClick={() => setAberto(aberto === "responsavel" ? null : "responsavel")}
                        >
                            <Plus aria-hidden />
                            Adicionar responsável
                        </Button>
                    )}
                    {pode.aprovador && (
                        <Button
                            type="button"
                            variant="ghost"
                            aria-expanded={aberto === "aprovador"}
                            onClick={() => setAberto(aberto === "aprovador" ? null : "aprovador")}
                        >
                            {aprovador ? "Trocar aprovador" : "Definir aprovador"}
                        </Button>
                    )}
                </div>
            )}

            {aberto === "responsavel" && pode.responsaveis && (
                <div className="mt-4">
                    <BuscaDePessoa
                        id={`responsavel-${registroId}`}
                        rotulo="Adicionar responsável"
                        fora={responsaveis}
                        aoEscolher={(pessoa) =>
                            void executar(
                                () => adicionarColaboradores(registroId, { colaboradores: [pessoa.id] }),
                                () => setAberto(null),
                            )
                        }
                    />
                </div>
            )}
            {aberto === "aprovador" && pode.aprovador && (
                <div className="mt-4">
                    <BuscaDePessoa
                        id={`aprovador-${registroId}`}
                        rotulo={aprovador ? "Novo aprovador" : "Aprovador"}
                        papel="APROVADOR"
                        fora={[aprovador]}
                        aoEscolher={(pessoa) =>
                            void executar(
                                () => definirAprovador(registroId, { usuarioId: pessoa.id }),
                                () => setAberto(null),
                            )
                        }
                    />
                </div>
            )}

            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </section>
    );
}

function Etiqueta({ children }: { children: ReactNode }) {
    return <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{children}</span>;
}
