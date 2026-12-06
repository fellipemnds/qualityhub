import { ChevronDown, CircleCheck, CircleDashed, Clock, PencilLine } from "lucide-react";
import { Link } from "react-router";
import type { BuscarPorIdInvestigacao200AcoesCorretivasItem } from "@/api/gerado";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { TextoComLinks } from "@/components/texto-com-links";
import { nomeDeChamada } from "@/lib/pessoa";
import { andamentoDaAcao, type SituacaoDoPasso } from "./a3";

const ICONE: Record<SituacaoDoPasso, typeof CircleCheck> = {
    feito: CircleCheck,
    espera: Clock,
    edita: PencilLine,
    fazer: CircleDashed,
};

// A última etapa da A3 (516:71890), só leitura: como cada contramedida vai ser conferida e em que passo ela está. Uma
// linha por ação; o <details> abre o completo (como verificar, quem, quando e o andamento)
export function CheckDeEfetividade({
    acoes,
    className,
}: {
    acoes: BuscarPorIdInvestigacao200AcoesCorretivasItem[];
    className: string;
}) {
    return (
        <section id="a3-check" aria-labelledby="a3-check-titulo" className={className}>
            <h2 id="a3-check-titulo" className="text-lg font-semibold">
                Check de efetividade
            </h2>
            <p className="text-sm text-muted-foreground">
                Não se preenche: resume como cada contramedida vai ser conferida e, depois, o resultado da Verificação.
            </p>
            {acoes.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma contramedida ainda.</p>
            ) : (
                <ul className="mt-2 flex flex-col gap-2">
                    {acoes.map((acao) => (
                        <li key={acao.id}>
                            <Acao acao={acao} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function Acao({ acao }: { acao: BuscarPorIdInvestigacao200AcoesCorretivasItem }) {
    const { passos, resumo } = andamentoDaAcao(acao);
    return (
        <details className="group rounded-lg border">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1 truncate text-sm">
                    {acao.codigo ?? "Rascunho"}
                    {acao.descricao ? ` · ${acao.descricao}` : ""}
                </span>
                <span className="hidden items-center gap-1 sm:flex" aria-hidden>
                    {passos.map((passo, i) => {
                        const Icone = ICONE[passo.situacao];
                        return (
                            <span key={passo.nome} className="flex items-center gap-1">
                                {i > 0 && <span className="h-0.5 w-3 rounded-full bg-border" />}
                                <Icone className="size-3.5 text-muted-foreground" />
                            </span>
                        );
                    })}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground">{resumo}</span>
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="grid gap-6 border-t px-4 py-4 md:grid-cols-[minmax(0,1fr)_18rem]">
                <dl className="flex flex-col gap-3 text-sm">
                    <div>
                        <dt className="text-xs text-muted-foreground">Como verificar</dt>
                        <dd className="break-words whitespace-pre-line">
                            <TextoComLinks texto={acao.instrucoesVerificacao ?? "—"} />
                        </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                        <div>
                            <dt className="text-xs text-muted-foreground">Quem vai verificar</dt>
                            <dd className="mt-1 flex items-center gap-2">
                                {acao.aprovador ? (
                                    <>
                                        <AvatarDaPessoa pessoa={acao.aprovador} className="size-6" />
                                        {nomeDeChamada(acao.aprovador)}
                                    </>
                                ) : (
                                    "O aprovador da ação, quando for definido"
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs text-muted-foreground">Quando</dt>
                            <dd className="mt-1">
                                {acao.verificacao ? (
                                    <Link to={`/verificacoes/${acao.verificacao.id}`} className="hover:underline">
                                        {acao.verificacao.codigo ?? "A verificação"} ›
                                    </Link>
                                ) : (
                                    "Em quantos dias, quem finalizar a execução escolhe."
                                )}
                            </dd>
                        </div>
                    </div>
                </dl>
                <div className="text-sm md:border-l md:pl-6">
                    <p className="text-xs text-muted-foreground">Andamento</p>
                    <ol className="mt-2 flex flex-col gap-2">
                        {passos.map((passo) => {
                            const Icone = ICONE[passo.situacao];
                            return (
                                <li key={passo.nome} className="flex gap-2">
                                    <Icone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                                    <span>
                                        {passo.nome}
                                        <span className="block text-xs text-muted-foreground">{passo.texto}</span>
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            </div>
        </details>
    );
}
