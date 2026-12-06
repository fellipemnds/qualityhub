import { Paperclip } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { ComentarNC201Mencoes, ComentarNCBodyConteudo } from "@/api/gerado";
import { TextoComLinks } from "@/components/texto-com-links";
import { ehEnderecoWeb } from "@/lib/conteudo";
import { caminhoDoItem } from "@/lib/itens-da-nc";
import { nomeDeChamada } from "@/lib/pessoa";

export type Mencoes = ComentarNC201Mencoes;

type No = NonNullable<ComentarNCBodyConteudo["content"][number]["content"]>[number];

// O comentário montado a partir do JSON, nó a nó, como elementos do React: nunca HTML, então nenhum texto vira tag
// (risco de XSS, plano §7). O texto sem link marcado ainda ganha os endereços clicáveis (B8). A chave é a posição no
// texto, como na TextoComLinks: cada parágrafo e cada nó a avança, então ela não se repete. As menções guardam só o id;
// o nome, o código e o arquivo vêm resolvidos da API (mencoes)
export function ConteudoDoComentario({ conteudo, mencoes }: { conteudo: ComentarNCBodyConteudo; mencoes: Mencoes }) {
    let posicao = 0;
    return (
        <div className="flex flex-col gap-1 text-sm break-words">
            {conteudo.content.map((paragrafo) => {
                const chave = posicao++;
                return (
                    <p key={chave} className="min-h-5">
                        {(paragrafo.content ?? []).map((no) => {
                            const inicio = posicao;
                            posicao += no.type === "text" ? no.text.length : 1;
                            return <Trecho key={inicio} no={no} mencoes={mencoes} />;
                        })}
                    </p>
                );
            })}
        </div>
    );
}

function Trecho({ no, mencoes }: { no: No; mencoes: Mencoes }) {
    if (no.type === "hardBreak") return <br />;
    if (no.type === "mencaoPessoa") {
        const pessoa = mencoes.pessoas.find((p) => p.id === no.attrs.id);
        return <span className="font-medium">@{pessoa ? nomeDeChamada(pessoa) : "pessoa"}</span>;
    }
    if (no.type === "mencaoItem") {
        const item = mencoes.itens.find((i) => i.id === no.attrs.id);
        return item ? (
            <Link to={caminhoDoItem(item.tipo, item.id)} className="font-medium underline underline-offset-4">
                #{item.codigo}
            </Link>
        ) : (
            <span className="text-muted-foreground">#item</span>
        );
    }
    if (no.type === "mencaoAnexo") {
        const anexo = mencoes.anexos.find((a) => a.id === no.attrs.id);
        // O anexo excluído leva a menção (spec D-7): o nó fica no texto e diz o que houve
        return anexo ? (
            <a
                href={`/api/anexos/${anexo.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium underline underline-offset-4"
            >
                <Paperclip className="size-3.5" aria-hidden />
                {anexo.nome}
            </a>
        ) : (
            <span className="text-muted-foreground italic">anexo removido</span>
        );
    }
    const marcas = no.marks ?? [];
    const link = marcas.find((m) => m.type === "link");
    let trecho: ReactNode =
        link && ehEnderecoWeb(link.attrs.href) ? (
            <a
                href={link.attrs.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline underline-offset-4"
            >
                {no.text}
            </a>
        ) : (
            <TextoComLinks texto={no.text} />
        );
    if (marcas.some((m) => m.type === "italic")) trecho = <em>{trecho}</em>;
    if (marcas.some((m) => m.type === "bold")) trecho = <strong>{trecho}</strong>;
    return trecho;
}
