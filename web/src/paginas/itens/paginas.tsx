import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import {
    type BuscarPorIdAcaoCorretiva200,
    type BuscarPorIdInvestigacao200,
    type BuscarPorIdVerificacao200,
    criarRascunhoAcaoCorretiva,
    useBuscarPorIdAcaoCorretiva,
    useBuscarPorIdClassificacao,
    useBuscarPorIdContencao,
    useBuscarPorIdInvestigacao,
    useBuscarPorIdNC,
    useBuscarPorIdVerificacao,
} from "@/api/gerado";
import { EstadoBadge } from "@/components/estado-badge";
import { EsqueletoDeLista, TelaDaConsulta } from "@/components/estado-da-tela";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { TextoComLinks } from "@/components/texto-com-links";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/lib/acao";
import { diaNaTela } from "@/lib/datas";
import { podeCriar } from "@/lib/itens-da-nc";
import { rotuloDoItem } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import { ACAO_CORRETIVA, CLASSIFICACAO, CONTENCAO, INVESTIGACAO, VERIFICACAO } from "./config";
import { FormularioA3 } from "./formulario-a3";
import { PaginaDoItem } from "./pagina-do-item";

// As rotas da T-07: cada uma busca o seu tipo e entrega à página comum. A chave é o id: trocar de item zera o formulário
const voltar = (
    <Button variant="outline" asChild>
        <Link to="/ncs">Ver as NCs</Link>
    </Button>
);

export function PaginaClassificacao() {
    const { id = "" } = useParams();
    const consulta = useBuscarPorIdClassificacao(id);
    return (
        <TelaDaConsulta consulta={consulta} linkDoNaoEncontrado={voltar}>
            {({ data }) => (
                // Sem portão (Q22), nunca reprovada
                <PaginaDoItem key={data.id} item={{ ...data, ultimoMotivoReprovacao: null }} config={CLASSIFICACAO} />
            )}
        </TelaDaConsulta>
    );
}

export function PaginaContencao() {
    const { id = "" } = useParams();
    const consulta = useBuscarPorIdContencao(id);
    return (
        <TelaDaConsulta consulta={consulta} linkDoNaoEncontrado={voltar}>
            {({ data }) => <PaginaDoItem key={data.id} item={data} config={CONTENCAO} />}
        </TelaDaConsulta>
    );
}

export function PaginaInvestigacao() {
    const { id = "" } = useParams();
    const consulta = useBuscarPorIdInvestigacao(id);
    return (
        <TelaDaConsulta consulta={consulta} linkDoNaoEncontrado={voltar}>
            {({ data }) => (
                <PaginaDoItem
                    key={data.id}
                    item={data}
                    config={INVESTIGACAO}
                    formulario={{
                        titulo: "A3",
                        render: ({ edita, aoMudar }) => (
                            <FormularioA3 investigacao={data} edita={edita} aoMudar={aoMudar} />
                        ),
                    }}
                    extra={<AcoesDaInvestigacao investigacao={data} />}
                />
            )}
        </TelaDaConsulta>
    );
}

export function PaginaAcaoCorretiva() {
    const { id = "" } = useParams();
    const consulta = useBuscarPorIdAcaoCorretiva(id);
    return (
        <TelaDaConsulta consulta={consulta} linkDoNaoEncontrado={voltar}>
            {({ data }) => (
                <PaginaDoItem
                    key={data.id}
                    item={data}
                    config={ACAO_CORRETIVA}
                    aoLadoDoEstado={data.planoAprovado && <Selo>Plano aprovado</Selo>}
                />
            )}
        </TelaDaConsulta>
    );
}

// A verificação não traz a NC: ela vem da ação, que a página busca também e mostra no "Sobre a ação" (ui-ux.md §7.11)
export function PaginaVerificacao() {
    const { id = "" } = useParams();
    const consulta = useBuscarPorIdVerificacao(id);
    return (
        <TelaDaConsulta consulta={consulta} linkDoNaoEncontrado={voltar}>
            {({ data }) => <VerificacaoComAcao key={data.id} verificacao={data} />}
        </TelaDaConsulta>
    );
}

function VerificacaoComAcao({ verificacao }: { verificacao: BuscarPorIdVerificacao200 }) {
    const consulta = useBuscarPorIdAcaoCorretiva(verificacao.acaoCorretivaId);
    return (
        <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeLista />} linkDoNaoEncontrado={voltar}>
            {({ data: acao }) => (
                <PaginaDoItem
                    item={{
                        ...verificacao,
                        naoConformidadeId: acao.naoConformidadeId,
                        // Sem portão, nunca reprovada
                        ultimoMotivoReprovacao: null,
                    }}
                    config={VERIFICACAO}
                    aoLadoDoEstado={
                        verificacao.prazo && (
                            <span className="text-sm text-muted-foreground tabular-nums">
                                Prazo {diaNaTela(verificacao.prazo)}
                            </span>
                        )
                    }
                    extra={<SobreAAcao acao={acao} />}
                />
            )}
        </TelaDaConsulta>
    );
}

// O que importa para verificar a eficácia: a ação (o plano, as instruções, a evidência e quando foi executada)
function SobreAAcao({ acao }: { acao: BuscarPorIdAcaoCorretiva200 }) {
    const linhas: [string, string][] = [
        ["O que foi feito", acao.descricao ?? "—"],
        ["Como verificar", acao.instrucoesVerificacao ?? "—"],
        ["Evidência", acao.evidencia ?? "—"],
        ["Executada em", diaNaTela(acao.executadoEm)],
    ];
    return (
        <section aria-labelledby="titulo-sobre-a-acao" className="rounded-xl border bg-card p-5 sm:p-6">
            <h2 id="titulo-sobre-a-acao" className="text-lg font-semibold">
                <Link to={`/acoes-corretivas/${acao.id}`} className="underline-offset-4 hover:underline">
                    Sobre a ação {acao.codigo ?? ""}
                </Link>
            </h2>
            <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                {linhas.map(([rotulo, valor]) => (
                    <div key={rotulo} className="contents">
                        <dt className="text-sm text-muted-foreground">{rotulo}</dt>
                        <dd className="text-sm break-words whitespace-pre-line">
                            <TextoComLinks texto={valor} />
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

function Selo({ children }: { children: string }) {
    return <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{children}</span>;
}

// As ações corretivas ligadas à investigação (T-07, a particularidade da Investigação), com a "Nova ação corretiva",
// que nasce ligada a ela (RN-49): só com ela aberta, e a NC também
function AcoesDaInvestigacao({ investigacao }: { investigacao: BuscarPorIdInvestigacao200 }) {
    const eu = useEu();
    const navegar = useNavigate();
    const cache = useQueryClient();
    const nc = useBuscarPorIdNC(investigacao.naoConformidadeId);
    const { recusa, executar } = useAcao(() => cache.invalidateQueries());
    const estadoDaNC = nc.data?.status === 200 ? nc.data.data.estado : null;
    const pode =
        estadoDaNC !== null &&
        podeCriar("ACAO_CORRETIVA", estadoDaNC, eu?.papeis ?? [], investigacao.estado === "ABERTO" ? 1 : 0);

    function nova() {
        void executar(
            () => criarRascunhoAcaoCorretiva(investigacao.naoConformidadeId, { investigacaoId: investigacao.id }),
            (resposta) => void navegar(`/acoes-corretivas/${(resposta.data as { id: string }).id}`),
        );
    }

    return (
        <section aria-labelledby="titulo-acoes" className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="titulo-acoes" className="text-lg font-semibold">
                    Contramedidas
                </h2>
                {pode && (
                    <Button variant="outline" onClick={nova}>
                        <Plus aria-hidden />
                        Nova ação corretiva
                    </Button>
                )}
            </div>
            {recusa && (
                <div className="mt-4">
                    <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />
                </div>
            )}
            {investigacao.acoesCorretivas.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">Nenhuma ação ligada.</p>
            ) : (
                <ul className="mt-3 flex flex-col">
                    {investigacao.acoesCorretivas.map((acao) => (
                        <li key={acao.id}>
                            <Link
                                to={`/acoes-corretivas/${acao.id}`}
                                className="-mx-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-2 py-2 hover:bg-muted"
                            >
                                <span className="min-w-0 flex-1 truncate text-sm">
                                    {rotuloDoItem({ ...acao, tipo: "ACAO_CORRETIVA" })}
                                </span>
                                {acao.planoAprovado && (
                                    <span className="text-xs text-muted-foreground">Plano aprovado</span>
                                )}
                                {acao.prazo && (
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        Prazo {diaNaTela(acao.prazo)}
                                    </span>
                                )}
                                <EstadoBadge estado={acao.estado} />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
