import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic } from "lucide-react";
import type { ComentarNCBodyConteudo } from "@/api/gerado";
import { Button } from "@/components/ui/button";
import { ehEnderecoWeb, limparConteudo } from "@/lib/conteudo";

// O editor do comentário (Tiptap, spec D-1 e D-2): parágrafo, quebra de linha (Shift+Enter), negrito, itálico e link.
// Os outros nós do StarterKit ficam desligados, então nem o colar os traz. O link nasce do endereço digitado ou colado
// (autolink), só http e https; o backend confere de novo
export function EditorDeComentario({
    rotulo,
    aoEnviar,
}: {
    rotulo: string;
    // Devolve se gravou: só então o campo esvazia
    aoEnviar: (conteudo: ComentarNCBodyConteudo) => Promise<boolean>;
}) {
    const editor = useEditor({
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
        ],
        editorProps: {
            attributes: {
                role: "textbox",
                "aria-multiline": "true",
                "aria-label": rotulo,
                class: "min-h-20 px-3 py-2 text-sm outline-none [&_a]:underline [&_p]:min-h-5",
            },
        },
    });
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
        if (await aoEnviar(limparConteudo(editor.getJSON()))) editor.commands.clearContent();
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="relative rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring">
                {estado.vazio && (
                    <span
                        aria-hidden
                        className="pointer-events-none absolute top-2 left-3 text-sm text-muted-foreground"
                    >
                        Escreva um comentário
                    </span>
                )}
                <EditorContent editor={editor} />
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
                    Comentar
                </Button>
            </div>
        </div>
    );
}
