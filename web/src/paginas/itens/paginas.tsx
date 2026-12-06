import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, CircleCheck, Plus, RotateCcw } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import {
    type BuscarPorIdAcaoCorretiva200,
    type BuscarPorIdInvestigacao200,
    type BuscarPorIdVerificacao200,
    criarAcaoSeguinte,
    criarRascunhoAcaoCorretiva,
    useBuscarPorIdAcaoCorretiva,
    useBuscarPorIdClassificacao,
    useBuscarPorIdContencao,
    useBuscarPorIdInvestigacao,
    useBuscarPorIdNC,
    useBuscarPorIdVerificacao,
    useListarAtribuicoes,
} from "@/api/gerado";
import { EstadoBadge } from "@/components/estado-badge";
import { EsqueletoDeDetalhe, EsqueletoDeLista, TelaDaConsulta } from "@/components/estado-da-tela";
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
        <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeDetalhe />} linkDoNaoEncontrado={voltar}>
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
        <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeDetalhe />} linkDoNaoEncontrado={voltar}>
            {({ data }) => <PaginaDoItem key={data.id} item={data} config={CONTENCAO} />}
        </TelaDaConsulta>
    );
}

export function PaginaInvestigacao() {
    const { id = "" } = useParams();
    const consulta = useBuscarPorIdInvestigacao(id);
    return (
        <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeDetalhe />} linkDoNaoEncontrado={voltar}>
            {({ data }) => (
                <PaginaDoItem
                    key={data.id}
                    item={data}
                    config={INVESTIGACAO}
                    formulario={{
                        render: ({ edita, aoMudar, idDoFormulario }) => (
                            <FormularioA3
                                investigacao={data}
                                edita={edita}
                                aoMudar={aoMudar}
                                idDoFormulario={idDoFormulario}
                                contramedidas={<AcoesDaInvestigacao investigacao={data} />}
                            />
                        ),
                    }}
                />
            )}
        </TelaDaConsulta>
    );
}

export function PaginaAcaoCorretiva() {
    const { id = "" } = useParams();
    const consulta = useBuscarPorIdAcaoCorretiva(id);
    return (
        <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeDetalhe />} linkDoNaoEncontrado={voltar}>
            {({ data }) => (
                <PaginaDoItem
                    key={data.id}
                    item={data}
                    config={ACAO_CORRETIVA}
                    aoLadoDoEstado={data.planoAprovado && <Selo>Plano aprovado</Selo>}
                    noGrupo={{
                        Plano: { depoisDe: "prazo", conteudo: <InvestigacaoDaAcao id={data.investigacaoId} /> },
                    }}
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
        <TelaDaConsulta consulta={consulta} esqueleto={<EsqueletoDeDetalhe />} linkDoNaoEncontrado={voltar}>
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
                    sobre={
                        <>
                            <AcaoSeguinte verificacao={verificacao} acaoId={acao.id} />
                            <SobreAAcao acao={acao} />
                        </>
                    }
                />
            )}
        </TelaDaConsulta>
    );
}

// A verificação parcialmente eficaz pede outra ação (docs/specs/acao-seguinte.md): ela não nasce sozinha. Um responsável
// pela ação anterior (ou o gerente) olha o que aconteceu e a cria aqui; criada, a faixa leva a ela. O backend confere
// quem pode (403 com o motivo)
function AcaoSeguinte({ verificacao, acaoId }: { verificacao: BuscarPorIdVerificacao200; acaoId: string }) {
    const eu = useEu();
    const navegar = useNavigate();
    const cache = useQueryClient();
    const { recusa, executar } = useAcao(() => cache.invalidateQueries());
    const pendente = verificacao.estado === "FECHADO" && verificacao.resultado === "PARCIALMENTE_EFICAZ";
    const atribuicoes = useListarAtribuicoes(acaoId, { limit: 100 }, { query: { enabled: pendente } });
    if (!pendente) return null;
    // A regra do backend (verificacao.service.ts): o gerente, ou o editor que é responsável ativo da ação anterior
    const papeis = eu?.papeis ?? [];
    const responsavel =
        atribuicoes.data?.status === 200 &&
        atribuicoes.data.data.itensDaPagina.some(
            (a) => a.id === eu?.id && a.ativo && a.funcoes.some((f) => f.funcao === "COLABORADOR"),
        );
    const cria = papeis.includes("GERENTE") || (papeis.includes("EDITOR") && responsavel);

    function criar() {
        void executar(
            () => criarAcaoSeguinte(verificacao.id),
            (resposta) => void navegar(`/acoes-corretivas/${(resposta.data as { id: string }).id}`),
        );
    }

    return (
        <section aria-label="Ação seguinte" className="flex flex-col gap-3 rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-start gap-3 text-sm">
                    <RotateCcw className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    {verificacao.acaoSeguinteId
                        ? "Esta ação foi parcialmente eficaz. A ação seguinte já foi criada."
                        : "Esta ação foi parcialmente eficaz. Falta criar outra ação para completar a correção."}
                </p>
                {verificacao.acaoSeguinteId ? (
                    <Button variant="outline" asChild>
                        <Link to={`/acoes-corretivas/${verificacao.acaoSeguinteId}`}>
                            Abrir a ação seguinte
                            <ChevronRight aria-hidden />
                        </Link>
                    </Button>
                ) : (
                    cria && <Button onClick={criar}>Criar outra ação</Button>
                )}
            </div>
            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}
        </section>
    );
}

// O que importa para verificar a eficácia, no topo como o "Sobre a NC" dos outros (510:66857): a ação (o plano, as
// instruções, a evidência e quando foi executada); a NC continua no caminho da capa
function SobreAAcao({ acao }: { acao: BuscarPorIdAcaoCorretiva200 }) {
    const linhas: [string, string][] = [
        ["Plano", acao.descricao ?? "—"],
        ["Instruções de verificação", acao.instrucoesVerificacao ?? "—"],
        ["Evidência", acao.evidencia ?? "—"],
        ["Executada em", diaNaTela(acao.executadoEm)],
    ];
    return (
        <section aria-labelledby="titulo-sobre-a-acao" className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
                <h2 id="titulo-sobre-a-acao" className="text-lg font-semibold">
                    Sobre a ação
                </h2>
                <Link
                    to={`/acoes-corretivas/${acao.id}`}
                    className="inline-flex shrink-0 items-center gap-0.5 text-sm tabular-nums hover:underline"
                    aria-label={`Abrir a ${acao.codigo ?? "ação"}`}
                >
                    {acao.codigo ?? "Abrir a ação"}
                    <ChevronRight className="size-4" aria-hidden />
                </Link>
            </div>
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm lg:grid-cols-[12rem_minmax(0,1fr)]">
                {linhas.map(([rotulo, valor]) => (
                    <div key={rotulo} className="contents">
                        <dt className="text-muted-foreground">{rotulo}</dt>
                        <dd className="break-words whitespace-pre-line">
                            <TextoComLinks texto={valor} />
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

// A investigação de que a ação nasceu, no Plano (516:71511): o vínculo não muda (RN-49), então é só leitura
function InvestigacaoDaAcao({ id }: { id: string }) {
    const consulta = useBuscarPorIdInvestigacao(id);
    const investigacao = consulta.data?.status === 200 ? consulta.data.data : null;
    return (
        <div className="flex flex-col gap-1 text-sm">
            <p className="text-muted-foreground">Investigação</p>
            {investigacao ? (
                <Link to={`/investigacoes/${id}`} className="inline-flex min-w-0 items-center gap-0.5 hover:underline">
                    <span className="truncate">
                        {investigacao.codigo ?? "Rascunho"}
                        {investigacao.realProblema ? ` · ${investigacao.realProblema}` : ""}
                    </span>
                    <ChevronRight className="size-4 shrink-0" aria-hidden />
                </Link>
            ) : (
                <p>…</p>
            )}
            <p className="text-muted-foreground">A ação nasceu dela, e o vínculo não muda.</p>
        </div>
    );
}

// Um fato do item ao lado do estado (516:71589): o ícone e o texto, sem pílula, para não parecer um segundo estado
function Selo({ children }: { children: string }) {
    return (
        <span className="inline-flex items-center gap-1 text-sm">
            <CircleCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {children}
        </span>
    );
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
