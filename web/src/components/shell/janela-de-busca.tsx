import { Clock, Search } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { type KeyboardEvent, useEffect, useId, useState } from "react";
import { Link, useNavigate } from "react-router";
import { type BuscarRegistros200ItensItem, type BuscarRegistrosTipo, useBuscarRegistros } from "@/api/gerado";
import { EstadoBadge } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import { destinosDoPapel } from "@/lib/destinos";
import { caminhoDoItem } from "@/lib/itens-da-nc";
import { guardarRecente, lerRecentes, type Recente } from "@/lib/recentes";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";
import { textoDoItem } from "@/lib/sugestoes-de-mencao";
import { cn } from "@/lib/utils";

type Item = Recente & Partial<Pick<BuscarRegistros200ItensItem, "estado" | "nc">>;

const TIPOS = Object.keys(ROTULO.tipo) as BuscarRegistrosTipo[];

// Espera a pessoa parar de digitar antes de buscar
function useTermoCalmo(termo: string, ms = 200) {
    const [calmo, setCalmo] = useState(termo);
    useEffect(() => {
        const relogio = setTimeout(() => setCalmo(termo), ms);
        return () => clearTimeout(relogio);
    }, [termo, ms]);
    return calmo;
}

// A busca (ui-ux.md §6.1, decisões (e) e (n); C-8 8.1): no computador, a janela de 760 px no centro; no celular, a tela
// cheia. Antes de digitar, os recentes (onde as setas andam), o Procurar em e o Ir para; com o termo ou o tipo, os
// resultados em grupos (NCs, Itens), as pílulas com a contagem e o total
export function JanelaDeBusca({ aberta, aoMudar }: { aberta: boolean; aoMudar: (aberta: boolean) => void }) {
    const eu = useEu();
    const navegar = useNavigate();
    const idDaLista = useId();
    const [termo, setTermo] = useState("");
    const [tipo, setTipo] = useState<BuscarRegistrosTipo | undefined>();
    const [ativo, setAtivo] = useState(0);
    const [recentes, setRecentes] = useState<Recente[]>([]);
    const calmo = useTermoCalmo(termo.trim());
    const buscando = calmo !== "" || tipo !== undefined;

    const busca = useBuscarRegistros(
        { q: calmo || undefined, tipo },
        { query: { enabled: aberta && buscando, placeholderData: (anterior) => anterior } },
    );
    const resposta = busca.data?.status === 200 ? busca.data.data : null;

    // A janela abre limpa, com os recentes do navegador
    useEffect(() => {
        if (aberta) {
            setTermo("");
            setTipo(undefined);
            setAtivo(0);
            setRecentes(lerRecentes());
        }
    }, [aberta]);

    const ncs = resposta?.itens.filter((i) => i.tipo === "NAO_CONFORMIDADE") ?? [];
    const filhos = resposta?.itens.filter((i) => i.tipo !== "NAO_CONFORMIDADE") ?? [];
    const opcoes: Item[] = buscando ? [...ncs, ...filhos] : recentes;
    const total = Object.values(resposta?.contagens ?? {}).reduce((soma, n) => soma + (n ?? 0), 0);
    const grupos: { titulo: string; itens: Item[] }[] = buscando
        ? [
              { titulo: "NCs", itens: ncs },
              { titulo: "Itens", itens: filhos },
          ]
        : [{ titulo: "Recentes", itens: recentes }];

    function abrir(item: Item) {
        guardarRecente(item);
        aoMudar(false);
        void navegar(caminhoDoItem(item.tipo, item.id));
    }

    function aoTeclar(evento: KeyboardEvent<HTMLInputElement>) {
        if (opcoes.length === 0) return;
        if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
            evento.preventDefault();
            const passo = evento.key === "ArrowDown" ? 1 : -1;
            setAtivo((atual) => (atual + passo + opcoes.length) % opcoes.length);
        }
        if (evento.key === "Enter") {
            evento.preventDefault();
            const item = opcoes[Math.min(ativo, opcoes.length - 1)];
            if (item) abrir(item);
        }
    }

    const idDaOpcao = (i: number) => `${idDaLista}-${i}`;
    const destinos = eu ? destinosDoPapel(eu.papeis).filter((d) => !d.admin) : [];
    let indice = -1;

    return (
        <DialogPrimitive.Root open={aberta} onOpenChange={aoMudar}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30 data-open:animate-in data-open:fade-in-0 motion-reduce:animate-none" />
                <DialogPrimitive.Content
                    aria-describedby={undefined}
                    className="fixed inset-0 z-50 flex flex-col bg-popover text-popover-foreground outline-none md:inset-auto md:top-[12vh] md:left-1/2 md:max-h-[70vh] md:w-[47.5rem] md:-translate-x-1/2 md:rounded-xl md:ring-1 md:ring-foreground/10"
                >
                    <DialogPrimitive.Title className="sr-only">Buscar</DialogPrimitive.Title>
                    <div className="flex items-center gap-2 border-b px-4 py-2">
                        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <input
                            // text, não search: o search traz o x do navegador, e o Esc já limpa e fecha
                            type="text"
                            enterKeyHint="search"
                            role="combobox"
                            aria-expanded={opcoes.length > 0}
                            aria-controls={idDaLista}
                            aria-activedescendant={
                                opcoes.length > 0 ? idDaOpcao(Math.min(ativo, opcoes.length - 1)) : undefined
                            }
                            aria-label="Buscar itens pelo código ou pelo texto"
                            placeholder="Buscar pelo código ou pelo texto"
                            className="min-h-11 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                            value={termo}
                            onChange={(evento) => {
                                setTermo(evento.target.value);
                                setAtivo(0);
                            }}
                            onKeyDown={aoTeclar}
                        />
                        <DialogPrimitive.Close asChild>
                            <Button variant="ghost" size="sm" className="md:hidden">
                                Cancelar
                            </Button>
                        </DialogPrimitive.Close>
                    </div>

                    {buscando && (
                        <fieldset className="flex flex-wrap gap-1.5 border-b px-4 py-2">
                            <legend className="sr-only">Procurar em</legend>
                            <PilulaDeTipo ligada={tipo === undefined} onClick={() => setTipo(undefined)}>
                                Tudo
                            </PilulaDeTipo>
                            {TIPOS.filter((t) => resposta?.contagens[t] || t === tipo).map((t) => (
                                <PilulaDeTipo
                                    key={t}
                                    ligada={tipo === t}
                                    onClick={() => setTipo(tipo === t ? undefined : t)}
                                >
                                    {ROTULO.tipo[t]} {resposta?.contagens[t] ?? 0}
                                </PilulaDeTipo>
                            ))}
                        </fieldset>
                    )}

                    <div className="flex min-h-0 flex-1 gap-6 overflow-y-auto p-2 md:p-3">
                        <div className="min-w-0 flex-1">
                            <div id={idDaLista} role="listbox" aria-label="Resultados" className="flex flex-col">
                                {grupos.map((grupo) =>
                                    grupo.itens.length === 0 ? null : (
                                        // O fieldset é o grupo da lista (role="group"), com o título na legenda
                                        <fieldset key={grupo.titulo} className="min-w-0">
                                            <legend className="px-2 pt-2 pb-1 text-xs font-semibold text-muted-foreground">
                                                {grupo.titulo}
                                            </legend>
                                            {grupo.itens.map((item) => {
                                                indice += 1;
                                                const i = indice;
                                                return (
                                                    // As setas e o Enter ficam no campo (aria-activedescendant): a opção não recebe o foco
                                                    <div
                                                        key={item.id}
                                                        id={idDaOpcao(i)}
                                                        role="option"
                                                        tabIndex={-1}
                                                        aria-selected={i === ativo}
                                                        className={cn(
                                                            "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm",
                                                            i === ativo && "bg-muted",
                                                        )}
                                                        onMouseMove={() => setAtivo(i)}
                                                        onClick={() => abrir(item)}
                                                        onKeyDown={(evento) => {
                                                            if (evento.key === "Enter") abrir(item);
                                                        }}
                                                    >
                                                        {!buscando && (
                                                            <Clock
                                                                className="size-4 shrink-0 text-muted-foreground"
                                                                aria-hidden
                                                            />
                                                        )}
                                                        <span className="min-w-0 flex-1">
                                                            <span className="font-medium">{item.codigo}</span>{" "}
                                                            <span className="text-muted-foreground">
                                                                · {ROTULO.tipo[item.tipo]}
                                                            </span>
                                                            <span className="block truncate text-muted-foreground">
                                                                {textoDoItem(item)}
                                                            </span>
                                                        </span>
                                                        {item.estado && <EstadoBadge estado={item.estado} />}
                                                    </div>
                                                );
                                            })}
                                        </fieldset>
                                    ),
                                )}
                            </div>
                            {buscando && resposta && opcoes.length === 0 && (
                                <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                                    Nada com “{calmo}”. Tente parte do código (NC-2026-0042) ou outra palavra.
                                </p>
                            )}
                            {!buscando && recentes.length === 0 && (
                                <p className="px-2 py-6 text-sm text-muted-foreground">
                                    Os itens que você abrir pela busca aparecem aqui.
                                </p>
                            )}
                        </div>

                        {!buscando && (
                            <div className="hidden w-56 shrink-0 flex-col gap-4 md:flex">
                                <fieldset>
                                    <legend className="px-2 pt-2 pb-1 text-xs font-semibold text-muted-foreground">
                                        Procurar em
                                    </legend>
                                    {TIPOS.map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            className="flex min-h-9 w-full items-center rounded-md px-2 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                                            onClick={() => setTipo(t)}
                                        >
                                            {ROTULO.tipo[t]}
                                        </button>
                                    ))}
                                </fieldset>
                                <nav aria-label="Ir para">
                                    <p className="px-2 pt-2 pb-1 text-xs font-semibold text-muted-foreground">
                                        Ir para
                                    </p>
                                    {destinos.map((destino) => (
                                        <Link
                                            key={destino.tela}
                                            to={destino.caminho}
                                            onClick={() => aoMudar(false)}
                                            className="flex min-h-9 items-center justify-between rounded-md px-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                                        >
                                            {destino.rotulo}
                                            {destino.tela === "PENDENCIAS" && (
                                                <span className="text-xs text-muted-foreground">G P</span>
                                            )}
                                            {destino.tela === "NCS" && (
                                                <span className="text-xs text-muted-foreground">G N</span>
                                            )}
                                        </Link>
                                    ))}
                                </nav>
                            </div>
                        )}
                    </div>

                    <div className="hidden items-center justify-between border-t px-4 py-2 text-xs text-muted-foreground md:flex">
                        <span>↑↓ mover · ↵ abrir · Esc fechar</span>
                        {buscando && resposta && (
                            <span role="status">
                                {total === 1 ? "1 item encontrado" : `${total} itens encontrados`}
                            </span>
                        )}
                    </div>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}

function PilulaDeTipo({
    ligada,
    onClick,
    children,
}: {
    ligada: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <Button
            type="button"
            size="sm"
            variant={ligada ? "secondary" : "ghost"}
            aria-pressed={ligada}
            className="rounded-full"
            onClick={onClick}
        >
            {children}
        </Button>
    );
}
