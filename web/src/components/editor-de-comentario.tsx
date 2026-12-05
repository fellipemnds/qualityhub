import { mergeAttributes } from "@tiptap/core";
import Mention, { type MentionOptions } from "@tiptap/extension-mention";
import { EditorContent, type JSONContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { SuggestionKeyDownProps, SuggestionOptions, SuggestionProps } from "@tiptap/suggestion";
import { Bold, ClipboardCheck, Italic, OctagonAlert, Paperclip, Search, Shield, Tag, Wrench } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { buscarRegistros, type ComentarNCBodyConteudo, listarAnexosDaNC, listarPessoas } from "@/api/gerado";
import { Button } from "@/components/ui/button";
import { ehEnderecoWeb, limparConteudo } from "@/lib/conteudo";
import { ROTULO } from "@/lib/rotulos";
import { proximoIndice, type Sugestao, sugestoesDeItensEAnexos, sugestoesDePessoas } from "@/lib/sugestoes-de-mencao";
import { cn } from "@/lib/utils";

const NO_MENU = 8;

// Os atributos do campo: o rótulo e, com o menu aberto, o que o leitor de tela precisa
const atributos = (rotulo: string, extra: Record<string, string>) => ({
    role: "textbox",
    "aria-multiline": "true",
    "aria-label": rotulo,
    class: "min-h-20 px-3 py-2 text-sm outline-none [&_a]:underline [&_p]:min-h-5",
    ...extra,
});

// carregando: a busca da tecla ainda não voltou (o @tiptap/suggestion chama o onUpdate com os itens vazios antes)
// O ícone de cada tipo no menu do #, os mesmos das etapas da NC (etapa-nc.tsx); o anexo fica com o clipe
const ICONE_DO_TIPO: Record<NonNullable<Sugestao["tipo"]>, typeof Tag> = {
    NAO_CONFORMIDADE: OctagonAlert,
    CONTENCAO: Shield,
    CLASSIFICACAO: Tag,
    INVESTIGACAO: Search,
    ACAO_CORRETIVA: Wrench,
    VERIFICACAO: ClipboardCheck,
};

function IconeDaSugestao({ s }: { s: Sugestao }) {
    if (s.no === "mencaoAnexo") return <Paperclip className="size-3.5 shrink-0" aria-hidden />;
    if (s.tipo === undefined) return null;
    const Icone = ICONE_DO_TIPO[s.tipo];
    return (
        <>
            <Icone className="size-3.5 shrink-0" aria-hidden />
            {/* O leitor de tela ouve o tipo, que o ícone só mostra */}
            <span className="sr-only">{ROTULO.tipo[s.tipo]}</span>
        </>
    );
}

type Menu = { itens: Sugestao[]; escolher: (s: Sugestao) => void; carregando: boolean };

// Um nó de menção (spec D-6, D-7): a pessoa com @, o item e o anexo com #. No editor, o rótulo vem do que foi escolhido;
// no comentário gravado, só o id (limparConteudo), e o nome sai da resposta da API
function noDeMencao(
    nome: Sugestao["no"],
    simbolo: "@" | "#",
    sugestao: Omit<SuggestionOptions<Sugestao, Sugestao>, "editor"> | null,
) {
    return Mention.extend<MentionOptions<Sugestao, Sugestao>>({
        name: nome,
        // O anexo entra pelo menu do #, que é do item: sem menu próprio
        ...(sugestao ? {} : { addProseMirrorPlugins: () => [] }),
    }).configure({
        renderText: ({ node }) => `${simbolo}${node.attrs.label ?? ""}`,
        renderHTML: ({ options, node }) => [
            "span",
            mergeAttributes({ class: "font-medium" }, options.HTMLAttributes),
            `${simbolo}${node.attrs.label ?? ""}`,
        ],
        ...(sugestao ? { suggestion: sugestao } : {}),
    });
}

// O editor do comentário (Tiptap, spec D-1 e D-2): parágrafo, quebra de linha (Shift+Enter), negrito, itálico e link.
// Os outros nós do StarterKit ficam desligados, então nem o colar os traz. O link nasce do endereço digitado ou colado
// (autolink), só http e https; o backend confere de novo. O @ menciona quem vê as NCs; o #, um item com código ou um
// anexo desta NC (4.5): o menu abre embaixo do campo, com setas, Enter ou Tab e Esc
export function EditorDeComentario({
    ncId,
    rotulo,
    textoDoBotao = "Comentar",
    dica = "Escreva um comentário",
    focar = false,
    conteudoInicial,
    aoEnviar,
}: {
    ncId: string;
    rotulo: string;
    textoDoBotao?: string;
    dica?: string;
    // A resposta abre longe do botão (depois do fio): o foco a leva para a tela
    focar?: boolean;
    // Para editar: o comentário gravado, com os rótulos das menções (paraOEditor)
    conteudoInicial?: JSONContent;
    // Devolve se gravou: só então o campo esvazia
    aoEnviar: (conteudo: ComentarNCBodyConteudo) => Promise<boolean>;
}) {
    // O menu vive no React; o editor fala com ele pelo ref (as funções da sugestão são criadas uma vez só)
    const [menu, setMenu] = useState<{ menu: Menu; indice: number } | null>(null);
    const atual = useRef(menu);
    const mostrar = (novo: typeof menu) => {
        atual.current = novo;
        setMenu(novo);
    };
    const teclar = ({ event }: SuggestionKeyDownProps) => {
        const aberto = atual.current;
        if (!aberto) return false;
        const total = aberto.menu.itens.length;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            mostrar({ ...aberto, indice: proximoIndice(aberto.indice, total, event.key === "ArrowDown" ? 1 : -1) });
            return true;
        }
        const escolhido = aberto.menu.itens[aberto.indice];
        if ((event.key === "Enter" || event.key === "Tab") && escolhido) {
            aberto.menu.escolher(escolhido);
            return true;
        }
        // O Enter de quem digitou mais rápido que a busca não quebra a linha no meio da menção
        if (event.key === "Enter" && aberto.menu.carregando) return true;
        if (event.key === "Escape") {
            mostrar(null);
            return true;
        }
        return false;
    };
    const abrir = (p: SuggestionProps<Sugestao, Sugestao>) =>
        mostrar({ menu: { itens: p.items, escolher: p.command, carregando: p.loading }, indice: 0 });
    const sugestao = (
        simbolo: "@" | "#",
        buscar: (texto: string) => Promise<Sugestao[]>,
    ): Omit<SuggestionOptions<Sugestao, Sugestao>, "editor"> => ({
        char: simbolo,
        // shortcut: uma busca por tecla, sem esperar a pessoa parar de digitar; se pesar no servidor, um debounce aqui
        items: ({ query }) => buscar(query.slice(0, 200)),
        // Como o command do Mention: o caractere do nó (o Backspace o devolve ao texto), sem espaço duplo quando já há um
        // depois, e o cursor no fim
        command: ({ editor: e, range, props }) => {
            const espacoDepois = e.state.selection.$to.nodeAfter?.text?.startsWith(" ") ?? false;
            e.chain()
                .focus()
                .insertContentAt({ ...range, to: range.to + (espacoDepois ? 1 : 0) }, [
                    {
                        type: props.no,
                        attrs: {
                            id: props.id,
                            label: props.rotulo,
                            mentionSuggestionChar: props.no === "mencaoPessoa" ? "@" : "#",
                        },
                    },
                    { type: "text", text: " " },
                ])
                .run();
            e.view.dom.ownerDocument.defaultView?.getSelection()?.collapseToEnd();
        },
        render: () => ({ onStart: abrir, onUpdate: abrir, onExit: () => mostrar(null), onKeyDown: teclar }),
    });

    const editor = useEditor({
        autofocus: focar ? "end" : false,
        content: conteudoInicial,
        extensions: [
            StarterKit.configure({
                blockquote: false,
                bulletList: false,
                code: false,
                codeBlock: false,
                heading: false,
                horizontalRule: false,
                listItem: false,
                listKeymap: false,
                orderedList: false,
                strike: false,
                underline: false,
                link: {
                    openOnClick: false,
                    autolink: true,
                    defaultProtocol: "https",
                    isAllowedUri: (url) => ehEnderecoWeb(url),
                },
            }),
            noDeMencao(
                "mencaoPessoa",
                "@",
                sugestao("@", async (busca) => {
                    const r = await listarPessoas({ busca: busca || undefined, mencionavel: "true", limit: NO_MENU });
                    return r.status === 200 ? sugestoesDePessoas(r.data.itensDaPagina) : [];
                }),
            ),
            noDeMencao(
                "mencaoItem",
                "#",
                sugestao("#", async (busca) => {
                    const [itens, anexos] = await Promise.all([
                        buscarRegistros({ q: busca || undefined }),
                        listarAnexosDaNC(ncId, { busca: busca || undefined, limit: 5 }),
                    ]);
                    return sugestoesDeItensEAnexos(
                        itens.status === 200 ? itens.data.itens : [],
                        anexos.status === 200 ? anexos.data.itensDaPagina : [],
                    ).slice(0, NO_MENU);
                }),
            ),
            noDeMencao("mencaoAnexo", "#", null),
        ],
        editorProps: { attributes: atributos(rotulo, {}) },
    });
    // O campo diz ao leitor de tela que o menu abriu e qual opção está ativa (o foco fica no campo, as setas mexem lá)
    const idDoMenu = useId();
    const opcaoAtiva = menu?.menu.itens[menu.indice] ? `${idDoMenu}-${menu.indice}` : undefined;
    useEffect(() => {
        if (editor.isDestroyed) return;
        editor.setOptions({
            editorProps: {
                ...editor.options.editorProps,
                attributes: atributos(rotulo, {
                    "aria-expanded": String(menu !== null),
                    ...(menu ? { "aria-controls": idDoMenu } : {}),
                    ...(opcaoAtiva ? { "aria-activedescendant": opcaoAtiva } : {}),
                }),
            },
        });
    }, [editor, menu, idDoMenu, opcaoAtiva, rotulo]);
    const estado = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            vazio: e.getText().trim() === "",
            negrito: e.isActive("bold"),
            italico: e.isActive("italic"),
        }),
    });

    async function enviar() {
        if (estado.vazio) return;
        // Quem envia pode fechar o editor (a resposta): aí ele já foi desmontado, e não há o que limpar
        if ((await aoEnviar(limparConteudo(editor.getJSON()))) && !editor.isDestroyed) editor.commands.clearContent();
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="relative rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring">
                {estado.vazio && (
                    <span
                        aria-hidden
                        className="pointer-events-none absolute top-2 left-3 text-sm text-muted-foreground"
                    >
                        {dica}
                    </span>
                )}
                <EditorContent editor={editor} />
                {menu && (
                    <div
                        id={idDoMenu}
                        role="listbox"
                        aria-label="Sugestões"
                        className="absolute top-full left-0 z-10 mt-1 flex w-full max-w-sm flex-col rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
                    >
                        {menu.menu.itens.length === 0 ? (
                            <p className="px-2 py-1.5 text-sm text-muted-foreground">
                                {menu.menu.carregando ? "Buscando…" : "Nada encontrado"}
                            </p>
                        ) : (
                            menu.menu.itens.map((s, i) => (
                                <div
                                    key={`${s.no}-${s.id}`}
                                    id={`${idDoMenu}-${i}`}
                                    role="option"
                                    // O foco fica no campo, que aponta a opção ativa (aria-activedescendant); o tabIndex
                                    // só deixa a opção focável pelo clique
                                    tabIndex={-1}
                                    aria-selected={i === menu.indice}
                                    // mousedown, não click: o foco fica no editor
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        menu.menu.escolher(s);
                                    }}
                                    className={cn(
                                        "flex min-h-11 cursor-pointer items-center gap-2 rounded-sm px-2 text-sm",
                                        i === menu.indice && "bg-accent text-accent-foreground",
                                    )}
                                >
                                    <IconeDaSugestao s={s} />
                                    <span className="shrink-0 font-medium">{s.rotulo}</span>
                                    <span className="min-w-0 truncate text-xs text-muted-foreground">{s.detalhe}</span>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
            <div className="flex items-center gap-1">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Negrito"
                    aria-pressed={estado.negrito}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                >
                    <Bold className="size-4" aria-hidden />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Itálico"
                    aria-pressed={estado.italico}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                    <Italic className="size-4" aria-hidden />
                </Button>
                <Button type="button" className="ml-auto" disabled={estado.vazio} onClick={() => void enviar()}>
                    {textoDoBotao}
                </Button>
            </div>
        </div>
    );
}
