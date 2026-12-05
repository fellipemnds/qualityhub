import type { ReactNode } from "react";
import type { ComentarNCBodyConteudo } from "@/api/gerado";
import { TextoComLinks } from "@/components/texto-com-links";
import { ehEnderecoWeb } from "@/lib/conteudo";

type No = NonNullable<ComentarNCBodyConteudo["content"][number]["content"]>[number];

// O comentário montado a partir do JSON, nó a nó, como elementos do React: nunca HTML, então nenhum texto vira tag
// (risco de XSS, plano §7). O texto sem link marcado ainda ganha os endereços clicáveis (B8). A chave é a posição no
// texto, como na TextoComLinks: cada parágrafo e cada nó a avança, então ela não se repete
export function ConteudoDoComentario({ conteudo }: { conteudo: ComentarNCBodyConteudo }) {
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
                            return <Trecho key={inicio} no={no} />;
                        })}
                    </p>
                );
            })}
        </div>
    );
}

function Trecho({ no }: { no: No }) {
    if (no.type === "hardBreak") return <br />;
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
