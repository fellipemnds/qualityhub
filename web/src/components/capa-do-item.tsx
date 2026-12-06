import { ChevronDown, ChevronRight, MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { BotaoBloqueado } from "@/components/botao-bloqueado";
import { EstadoBadge } from "@/components/estado-badge";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AcaoDoItem } from "@/lib/acoes-disponiveis";
import { nomeDeChamada } from "@/lib/pessoa";
import type { ROTULO } from "@/lib/rotulos";

type Estado = keyof typeof ROTULO.estado;

// O nome de cada ação na barra (ui-ux.md §10.2). O que abre diálogo termina em "…"
const NA_BARRA: Partial<Record<AcaoDoItem, string>> = {
    PUBLICAR: "Publicar",
    SUBMETER: "Enviar para aprovação",
    FINALIZAR_EXECUCAO: "Finalizar execução…",
    CONCLUIR: "Concluir verificação…",
    APROVAR: "Aprovar",
    REPROVAR: "Reprovar…",
    REABRIR: "Reabrir…",
};
// O "Mais": o que não é o caminho principal (ui-ux.md §8.2)
const NO_MAIS: Partial<Record<AcaoDoItem, { rotulo: string; dica: string }>> = {
    RETIRAR: { rotulo: "Retirar da aprovação", dica: "Volta a ser editável, sem decisão" },
    CANCELAR: { rotulo: "Cancelar…", dica: "Pede o motivo; não se desfaz" },
    EXCLUIR_RASCUNHO: { rotulo: "Excluir rascunho…", dica: "Apaga de vez" },
};

// O Salvar da capa envia o formulário dos Dados pelo id dele (o atributo `form`), de fora do <form>
export type SalvarNaCapa = { form: string; sujo: boolean; salvo: boolean };

type Acoes = {
    acoes: AcaoDoItem[];
    aoFazer: (acao: AcaoDoItem) => void;
    // Troca o nome de uma ação no tipo ("Enviar para fechamento", "Cancelar a NC…")
    nomes?: Partial<Record<AcaoDoItem, string>>;
    // Só para quem edita
    salvar?: SalvarNaCapa;
    // O próximo passo que ainda não dá para dar, com o que falta (B6): vira o BotaoBloqueado
    bloqueio?: { acao: AcaoDoItem; titulo: string; falta: string[] };
};

// A capa de um item (a NC e os filhos, T-06 e T-07; Figma 503:63847 e 516:71589): o caminho até o item (nos filhos), o
// título, o estado com o que o tipo acrescenta ao lado (a etapa, os indicadores) e os envolvidos, e as ações no canto:
// a principal, o Salvar e o Mais. No celular, a principal e o Salvar descem para a `AcoesNoCelular` (510:67998), no pé
// da página, e o Mais fica aqui
export function CapaDoItem({
    caminho,
    titulo,
    estado,
    aoLadoDoEstado,
    envolvidos = [],
    children,
    ...acoes
}: Acoes & {
    caminho?: { para: string; rotulo: string; atual: string };
    titulo: string;
    estado: Estado;
    aoLadoDoEstado?: ReactNode;
    envolvidos?: { id: string; nome: string }[];
    children?: ReactNode;
}) {
    return (
        <header className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:p-6 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 flex-col gap-2">
                {caminho && (
                    <nav aria-label="Caminho" className="min-w-0 text-sm text-muted-foreground">
                        <ol className="flex min-w-0 items-center gap-1">
                            <li className="min-w-0 truncate">
                                <Link to={caminho.para} className="hover:text-foreground hover:underline">
                                    {caminho.rotulo}
                                </Link>
                            </li>
                            <li aria-hidden>
                                <ChevronRight className="size-3.5 shrink-0" />
                            </li>
                            <li aria-current="page" className="shrink-0 tabular-nums">
                                {caminho.atual}
                            </li>
                        </ol>
                    </nav>
                )}
                <div className="flex items-start justify-between gap-3">
                    <h1 className="text-2xl font-semibold break-words">{titulo}</h1>
                    <span className="md:hidden">
                        <MenuMais {...acoes} compacto />
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <EstadoBadge estado={estado} />
                    {aoLadoDoEstado}
                    <Envolvidos pessoas={envolvidos} />
                </div>
                {children}
            </div>
            <div className="hidden shrink-0 flex-wrap items-center justify-end gap-2 md:flex">
                <Principais {...acoes} />
                <MenuMais {...acoes} />
            </div>
        </header>
    );
}

// A principal e o Salvar presos ao pé da tela no celular, acima da barra de navegação (510:67998). `sticky`, e não
// `fixed`: no fim da página ela pousa no lugar dela, sem cobrir o último cartão
export function AcoesNoCelular(acoes: Acoes) {
    if (!acoes.acoes.some((a) => NA_BARRA[a]) && !acoes.salvar) return null;
    return (
        <div className="sticky bottom-24 z-30 flex flex-wrap gap-2 rounded-xl border bg-card p-2 shadow-sm md:hidden [&>*]:flex-1">
            <Principais {...acoes} noPe />
        </div>
    );
}

function Principais({ acoes, aoFazer, nomes = {}, salvar, bloqueio, noPe = false }: Acoes & { noPe?: boolean }) {
    const naBarra = acoes.filter((a) => NA_BARRA[a]);
    return (
        <>
            {naBarra.map((acao, i) =>
                bloqueio?.acao === acao && bloqueio.falta.length > 0 ? (
                    <BotaoBloqueado
                        key={acao}
                        rotulo={nomes[acao] ?? NA_BARRA[acao] ?? acao}
                        titulo={bloqueio.titulo}
                        falta={bloqueio.falta}
                        acima={noPe}
                    />
                ) : (
                    <Button key={acao} variant={i === 0 ? "default" : "outline"} onClick={() => aoFazer(acao)}>
                        {nomes[acao] ?? NA_BARRA[acao]}
                    </Button>
                ),
            )}
            {salvar && (
                <Button type="submit" form={salvar.form} variant="outline" disabled={!salvar.sujo}>
                    {salvar.salvo && !salvar.sujo ? "Salvo" : "Salvar"}
                </Button>
            )}
            {salvar?.salvo && !salvar.sujo && (
                <span role="status" className="sr-only">
                    Salvo.
                </span>
            )}
        </>
    );
}

function MenuMais({ acoes, aoFazer, nomes = {}, compacto = false }: Acoes & { compacto?: boolean }) {
    const noMais = acoes.filter((a) => NO_MAIS[a]);
    if (noMais.length === 0) return null;
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                {compacto ? (
                    <Button variant="ghost" size="icon" aria-label="Mais ações">
                        <MoreHorizontal aria-hidden />
                    </Button>
                ) : (
                    <Button variant="outline">
                        Mais
                        <ChevronDown aria-hidden />
                    </Button>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
                {noMais.map((acao) => (
                    <DropdownMenuItem
                        key={acao}
                        className="flex flex-col items-start gap-0.5"
                        onSelect={() => aoFazer(acao)}
                    >
                        <span>{nomes[acao] ?? NO_MAIS[acao]?.rotulo}</span>
                        <span className="text-xs text-muted-foreground">{NO_MAIS[acao]?.dica}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

// Quem está no item, em iniciais (o nome inteiro está no painel Atribuições); até quatro, e o resto em número
function Envolvidos({ pessoas }: { pessoas: { id: string; nome: string }[] }) {
    if (pessoas.length === 0) return null;
    const visiveis = pessoas.slice(0, 4);
    const resto = pessoas.length - visiveis.length;
    return (
        <ul aria-label="Envolvidos" className="flex items-center gap-1">
            {visiveis.map((p) => (
                <li key={p.id} title={nomeDeChamada(p)}>
                    <AvatarDaPessoa pessoa={p} className="size-6" />
                    <span className="sr-only">{nomeDeChamada(p)}</span>
                </li>
            ))}
            {resto > 0 && <li className="text-xs text-muted-foreground">+{resto}</li>}
        </ul>
    );
}
