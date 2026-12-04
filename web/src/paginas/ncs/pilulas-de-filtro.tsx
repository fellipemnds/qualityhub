import { ChevronDown, X } from "lucide-react";
import type { ReactNode } from "react";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type Opcao<V extends string> = { valor: V; rotulo: string };

// A pílula do filtro (ui-ux.md §7.2): 32 px de desenho e 44 px de área de toque (o ::after). Ligada, fica escura, com o
// valor e o ✕ que tira o filtro num toque. shortcut: no celular abre o mesmo menu, não a folha que sobe do rodapé com
// a contagem de cada opção; trocar quando a C-10 olhar o celular
function Pilula({
    ligada,
    rotulo,
    aoLimpar,
    menu,
}: {
    ligada: boolean;
    rotulo: string;
    aoLimpar: () => void;
    menu: ReactNode;
}) {
    const area = "relative after:absolute after:inset-x-0 after:-inset-y-1.5";
    return (
        <DropdownMenu>
            <span
                className={cn(
                    "inline-flex h-8 shrink-0 items-center rounded-full border text-sm",
                    ligada ? "border-foreground bg-foreground text-background" : "bg-background",
                )}
            >
                <DropdownMenuTrigger className={cn(area, "flex h-full items-center gap-1 rounded-full pr-2 pl-3")}>
                    {rotulo}
                    {!ligada && <ChevronDown className="size-3.5" aria-hidden />}
                </DropdownMenuTrigger>
                {ligada && (
                    <button
                        type="button"
                        onClick={aoLimpar}
                        aria-label={`Tirar o filtro ${rotulo}`}
                        className={cn(area, "flex h-full items-center rounded-full pr-2.5 pl-0.5")}
                    >
                        <X className="size-3.5" aria-hidden />
                    </button>
                )}
            </span>
            <DropdownMenuContent align="start" className="max-h-80 min-w-64 overflow-y-auto">
                {menu}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

// Uma escolha só, entre as opções: "Estado: Aberta ✕" quando ligada
export function PilulaDeEscolha<V extends string>({
    nome,
    tudo,
    valor,
    opcoes,
    aoMudar,
}: {
    nome: string;
    tudo: string;
    valor: V | "";
    opcoes: Opcao<V>[];
    aoMudar: (valor: V | "") => void;
}) {
    const escolhida = opcoes.find((opcao) => opcao.valor === valor);
    return (
        <Pilula
            ligada={escolhida !== undefined}
            rotulo={escolhida ? `${nome}: ${escolhida.rotulo}` : nome}
            aoLimpar={() => aoMudar("")}
            menu={<Escolhas tudo={tudo} valor={valor} opcoes={opcoes} aoMudar={(novo) => aoMudar(novo as V)} />}
        />
    );
}

// O "Mais filtros": a origem, o período e o "sem aprovador" num menu só; ligada, mostra quantos
export function PilulaDeMaisFiltros({
    ligados,
    aoLimpar,
    secoes,
    semAprovador,
    aoMudarSemAprovador,
}: {
    ligados: number;
    aoLimpar: () => void;
    secoes: { nome: string; tudo: string; valor: string; opcoes: Opcao<string>[]; aoMudar: (valor: string) => void }[];
    semAprovador: boolean;
    aoMudarSemAprovador: (marcado: boolean) => void;
}) {
    return (
        <Pilula
            ligada={ligados > 0}
            rotulo={ligados > 0 ? `Mais filtros: ${ligados}` : "Mais filtros"}
            aoLimpar={aoLimpar}
            menu={
                <>
                    {secoes.map((secao) => (
                        <div key={secao.nome}>
                            <DropdownMenuLabel>{secao.nome}</DropdownMenuLabel>
                            <Escolhas
                                tudo={secao.tudo}
                                valor={secao.valor}
                                opcoes={secao.opcoes}
                                aoMudar={secao.aoMudar}
                            />
                            <DropdownMenuSeparator />
                        </div>
                    ))}
                    <DropdownMenuCheckboxItem
                        checked={semAprovador}
                        onCheckedChange={(marcado) => aoMudarSemAprovador(marcado === true)}
                    >
                        Sem aprovador
                    </DropdownMenuCheckboxItem>
                </>
            }
        />
    );
}

// As opções com o "tudo" no topo ("Todas as etapas"), que tira o filtro
function Escolhas({
    tudo,
    valor,
    opcoes,
    aoMudar,
}: {
    tudo: string;
    valor: string;
    opcoes: Opcao<string>[];
    aoMudar: (valor: string) => void;
}) {
    return (
        <DropdownMenuRadioGroup
            value={valor || "todos"}
            onValueChange={(novo) => aoMudar(novo === "todos" ? "" : novo)}
        >
            <DropdownMenuRadioItem value="todos">{tudo}</DropdownMenuRadioItem>
            {opcoes.map((opcao) => (
                <DropdownMenuRadioItem key={opcao.valor} value={opcao.valor}>
                    {opcao.rotulo}
                </DropdownMenuRadioItem>
            ))}
        </DropdownMenuRadioGroup>
    );
}
