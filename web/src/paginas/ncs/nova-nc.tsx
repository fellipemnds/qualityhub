import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useBlocker, useNavigate } from "react-router";
import {
    adicionarColaboradores,
    atualizarNC,
    type CriarRascunhoNCBody,
    type CriarRascunhoNCBodyOrigem,
    criarRascunhoNC,
    publicarNC,
    useListarPessoas,
} from "@/api/gerado";
import { CampoSetor } from "@/components/campo-setor";
import { EstadoDaTela } from "@/components/estado-da-tela";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Recusa } from "@/lib/acao";
import { hojeEmSaoPaulo } from "@/lib/datas";
import { faltaParaPublicar } from "@/lib/nova-nc";
import { ROTULO } from "@/lib/rotulos";
import { useEu } from "@/lib/sessao";

type Origem = CriarRascunhoNCBodyOrigem;
type Pessoa = { id: string; nome: string; setor: { nome: string } };

const ORIGENS = Object.keys(ROTULO.origem) as Origem[];

// T-05 Nova NC (ui-ux.md §7.6): os campos em três grupos, com a regra como ajuda fixa, e os responsáveis. O que falta
// para publicar é conferido antes, na tela (faltaParaPublicar). O rascunho nasce numa chamada e os colaboradores entram
// em outra (a rota de criar não os recebe); o Publicar faz a terceira. Se uma das seguintes falha, a NC já existe como
// rascunho: o próximo clique a atualiza, sem criar outra
export function NovaNC() {
    const eu = useEu();
    // Registrar é do EDITOR e do GERENTE (o mesmo do botão da T-04); a API confere de novo
    if (!eu?.papeis.some((papel) => papel === "EDITOR" || papel === "GERENTE")) {
        return <EstadoDaTela tipo="sem-permissao" />;
    }
    return <FormularioNovaNC />;
}

function FormularioNovaNC() {
    const navegar = useNavigate();
    const cache = useQueryClient();
    const [campos, setCampos] = useState({
        titulo: "",
        descricao: "",
        detectadoEm: hojeEmSaoPaulo(),
        processoAfetado: "",
        cliente: "",
        requisitoViolado: "",
    });
    const [origem, setOrigem] = useState<Origem | null>(null);
    const [setorId, setSetorId] = useState<number | null>(null);
    const [colaboradores, setColaboradores] = useState<Pessoa[]>([]);
    const [enviados, setEnviados] = useState<string[]>([]);
    const [criadaId, setCriadaId] = useState<string | null>(null);
    const [recusa, setRecusa] = useState<(Recusa & { jaSalva: boolean }) | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [sujo, setSujo] = useState(false);
    // Liberado depois de salvar: o navegar para a NC não pode cair na confirmação de saída
    const liberado = useRef(false);

    const bloqueio = useBlocker(
        ({ currentLocation, nextLocation }) =>
            sujo && !liberado.current && currentLocation.pathname !== nextLocation.pathname,
    );

    // Fechar a aba ou recarregar com algo preenchido: o aviso do próprio navegador
    useEffect(() => {
        if (!sujo) return;
        const avisar = (evento: BeforeUnloadEvent) => evento.preventDefault();
        window.addEventListener("beforeunload", avisar);
        return () => window.removeEventListener("beforeunload", avisar);
    }, [sujo]);

    function mudar(campo: keyof typeof campos, valor: string) {
        setCampos((atuais) => ({ ...atuais, [campo]: valor }));
        setSujo(true);
    }

    // Só o que foi preenchido: o rascunho aceita campos faltando, e o Publicar diz o que falta
    function corpo(): CriarRascunhoNCBody {
        const preenchidos = Object.fromEntries(
            Object.entries(campos)
                .map(([campo, valor]) => [campo, valor.trim()])
                .filter(([, valor]) => valor !== ""),
        );
        return {
            ...preenchidos,
            ...(origem ? { origem } : {}),
            ...(setorId !== null ? { setorId } : {}),
        };
    }

    async function salvar(publicar: boolean) {
        setRecusa(null);
        const falta = publicar ? faltaParaPublicar({ ...campos, origem, setorId }) : [];
        if (falta.length > 0) {
            const corpoDaFalta = {
                mensagem: "Falta preencher para publicar:",
                error: falta.map((m) => ({ mensagem: m })),
            };
            setRecusa({ status: 409, corpo: corpoDaFalta, jaSalva: criadaId !== null });
            return;
        }
        setEnviando(true);
        let id = criadaId;
        const recusar = (resposta: { status: number; data: unknown }) =>
            setRecusa({ status: resposta.status, corpo: resposta.data, jaSalva: id !== null });
        try {
            if (id === null) {
                const criada = await criarRascunhoNC(corpo());
                if (criada.status !== 201) return recusar(criada);
                id = criada.data.id;
                setCriadaId(id);
            } else {
                const atualizada = await atualizarNC(id, corpo());
                if (atualizada.status !== 200) return recusar(atualizada);
            }

            const novos = colaboradores.map((p) => p.id).filter((pessoa) => !enviados.includes(pessoa));
            if (novos.length > 0) {
                const resposta = await adicionarColaboradores(id, { colaboradores: novos });
                if (resposta.status !== 200) return recusar(resposta);
                setEnviados((atuais) => [...atuais, ...novos]);
            }

            if (publicar) {
                const publicada = await publicarNC(id);
                if (publicada.status !== 200) return recusar(publicada);
            }

            liberado.current = true;
            await cache.invalidateQueries({ queryKey: ["/api/nc"] });
            await navegar(`/ncs/${id}`);
        } catch {
            setRecusa({ status: 0, corpo: null, jaSalva: id !== null });
        } finally {
            setEnviando(false);
        }
    }

    function enviar(evento: FormEvent) {
        evento.preventDefault();
        void salvar(true);
    }

    return (
        <section aria-labelledby="titulo-nova-nc" className="mx-auto max-w-3xl">
            <h1 id="titulo-nova-nc" className="text-2xl font-semibold">
                Nova NC
            </h1>
            <form onSubmit={enviar} className="mt-6 flex flex-col gap-8" noValidate>
                {recusa && (
                    <div className="flex flex-col gap-2">
                        <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />
                        {recusa.jaSalva && (
                            <p className="text-sm text-muted-foreground">
                                A NC já foi salva como rascunho. Corrija e tente de novo: ela é atualizada, sem criar
                                outra.
                            </p>
                        )}
                    </div>
                )}

                <Grupo titulo="O que aconteceu">
                    <Campo id="titulo" rotulo="Título" ajuda="Pelo menos 5 caracteres.">
                        <Input
                            id="titulo"
                            autoFocus
                            maxLength={200}
                            aria-describedby="titulo-ajuda"
                            value={campos.titulo}
                            onChange={(e) => mudar("titulo", e.target.value)}
                        />
                    </Campo>
                    <Campo
                        id="descricao"
                        rotulo="Descrição"
                        ajuda="Pelo menos 20 caracteres: o que foi visto, onde e quando."
                    >
                        <Textarea
                            id="descricao"
                            rows={4}
                            aria-describedby="descricao-ajuda"
                            value={campos.descricao}
                            onChange={(e) => mudar("descricao", e.target.value)}
                        />
                    </Campo>
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Campo id="detectadoEm" rotulo="Detectada em">
                            <Input
                                id="detectadoEm"
                                type="date"
                                max={hojeEmSaoPaulo()}
                                value={campos.detectadoEm}
                                onChange={(e) => mudar("detectadoEm", e.target.value)}
                            />
                        </Campo>
                        <Campo id="origem" rotulo="Origem">
                            <Select
                                value={origem ?? ""}
                                onValueChange={(valor) => {
                                    setOrigem(valor as Origem);
                                    setSujo(true);
                                }}
                            >
                                <SelectTrigger id="origem" className="w-full">
                                    <SelectValue placeholder="Escolha a origem" />
                                </SelectTrigger>
                                <SelectContent>
                                    {ORIGENS.map((valor) => (
                                        <SelectItem key={valor} value={valor}>
                                            {ROTULO.origem[valor]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Campo>
                    </div>
                </Grupo>

                <Grupo titulo="Onde">
                    <CampoSetor
                        valor={setorId}
                        aoMudar={(id) => {
                            setSetorId(id);
                            setSujo(true);
                        }}
                    />
                    <Campo id="processoAfetado" rotulo="Processo afetado">
                        <Input
                            id="processoAfetado"
                            maxLength={200}
                            value={campos.processoAfetado}
                            onChange={(e) => mudar("processoAfetado", e.target.value)}
                        />
                    </Campo>
                    <Campo id="cliente" rotulo="Cliente (opcional)">
                        <Input
                            id="cliente"
                            maxLength={200}
                            value={campos.cliente}
                            onChange={(e) => mudar("cliente", e.target.value)}
                        />
                    </Campo>
                </Grupo>

                <Grupo titulo="O que foi violado">
                    <Campo id="requisitoViolado" rotulo="Requisito violado" ajuda="A norma, o procedimento ou o item.">
                        <Input
                            id="requisitoViolado"
                            maxLength={200}
                            aria-describedby="requisitoViolado-ajuda"
                            value={campos.requisitoViolado}
                            onChange={(e) => mudar("requisitoViolado", e.target.value)}
                        />
                    </Campo>
                </Grupo>

                <Grupo titulo="Responsáveis">
                    <Responsaveis
                        escolhidos={colaboradores}
                        travados={enviados}
                        aoMudar={(lista) => {
                            setColaboradores(lista);
                            setSujo(true);
                        }}
                    />
                </Grupo>

                <div className="flex flex-wrap gap-2 border-t pt-6">
                    <Button type="submit" disabled={enviando}>
                        Publicar
                    </Button>
                    <Button type="button" variant="outline" disabled={enviando} onClick={() => void salvar(false)}>
                        Salvar rascunho
                    </Button>
                    <Button type="button" variant="ghost" asChild>
                        <Link to="/ncs">Cancelar</Link>
                    </Button>
                </div>
            </form>

            <AlertDialog open={bloqueio.state === "blocked"}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Sair sem salvar?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {criadaId
                                ? "As mudanças depois do último salvar se perdem; o rascunho fica."
                                : "O que você preencheu nesta tela se perde."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => bloqueio.reset?.()}>Continuar editando</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => bloqueio.proceed?.()}>
                            Sair sem salvar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
    return (
        <fieldset className="flex flex-col gap-5">
            <legend className="mb-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {titulo}
            </legend>
            {children}
        </fieldset>
    );
}

function Campo({ id, rotulo, ajuda, children }: { id: string; rotulo: string; ajuda?: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{rotulo}</Label>
            {children}
            {ajuda && (
                <p id={`${id}-ajuda`} className="text-sm text-muted-foreground">
                    {ajuda}
                </p>
            )}
        </div>
    );
}

// Quem trata a NC junto com você: você entra sozinho (quem cria é colaborador); os outros, pela busca no nome. Quem já
// foi gravado não sai daqui: tirar alguém é no painel de atribuições da NC
function Responsaveis({
    escolhidos,
    travados,
    aoMudar,
}: {
    escolhidos: Pessoa[];
    travados: string[];
    aoMudar: (lista: Pessoa[]) => void;
}) {
    const eu = useEu();
    const [busca, setBusca] = useState("");
    const termo = busca.trim();
    const pessoas = useListarPessoas({ busca: termo, limit: 8 }, { query: { enabled: termo.length > 0 } });
    const fora = new Set([eu?.id, ...escolhidos.map((p) => p.id)]);
    const resultados =
        pessoas.data?.status === 200 ? pessoas.data.data.itensDaPagina.filter((p) => !fora.has(p.id)) : [];

    return (
        <div className="flex flex-col gap-3">
            <ul className="flex flex-wrap gap-2" aria-label="Responsáveis escolhidos">
                <li className="rounded-full bg-muted px-3 py-1 text-sm">{eu?.nome ?? "Você"} (você)</li>
                {escolhidos.map((pessoa) => (
                    <li
                        key={pessoa.id}
                        className="flex items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-3 text-sm"
                    >
                        {pessoa.nome}
                        {travados.includes(pessoa.id) ? (
                            <span className="w-2" />
                        ) : (
                            <button
                                type="button"
                                className="rounded-full p-1 hover:bg-background focus-visible:outline-2 focus-visible:outline-ring"
                                aria-label={`Tirar ${pessoa.nome}`}
                                onClick={() => aoMudar(escolhidos.filter((p) => p.id !== pessoa.id))}
                            >
                                <X className="size-3.5" aria-hidden />
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            <div className="flex flex-col gap-2">
                <Label htmlFor="busca-pessoa">Adicionar pessoa</Label>
                <Input
                    id="busca-pessoa"
                    type="search"
                    placeholder="Nome da pessoa"
                    autoComplete="off"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                />
            </div>
            {termo && (
                <ul className="flex flex-col rounded-lg border" aria-label="Pessoas encontradas">
                    {pessoas.isPending ? (
                        <li className="px-3 py-2 text-sm text-muted-foreground">Buscando…</li>
                    ) : resultados.length === 0 ? (
                        <li className="px-3 py-2 text-sm text-muted-foreground">Ninguém com “{termo}”.</li>
                    ) : (
                        resultados.map((pessoa) => (
                            <li key={pessoa.id}>
                                <button
                                    type="button"
                                    className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                                    onClick={() => {
                                        aoMudar([...escolhidos, pessoa]);
                                        setBusca("");
                                    }}
                                >
                                    <span className="font-medium">{pessoa.nome}</span>
                                    <span className="text-muted-foreground">{pessoa.setor.nome}</span>
                                </button>
                            </li>
                        ))
                    )}
                </ul>
            )}
        </div>
    );
}
