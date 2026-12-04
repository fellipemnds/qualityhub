import { pedacosComLinks } from "@/lib/links";

// O texto como veio, com os endereços http e https clicáveis (B8), abrindo em outra aba. A chave é a posição do
// pedaço no texto, que não se repete
export function TextoComLinks({ texto }: { texto: string }) {
    let posicao = 0;
    return pedacosComLinks(texto).map((p) => {
        const inicio = posicao;
        if (!("link" in p)) {
            posicao += p.texto.length;
            return p.texto;
        }
        posicao += p.link.length;
        return (
            <a
                key={inicio}
                href={p.link}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-foreground underline underline-offset-4"
            >
                {p.link}
            </a>
        );
    });
}
