export type Pedaco = { texto: string } | { link: string };

// Só http e https (B8, Matthew, 04/12): o href nasce do próprio casamento, então javascript: nunca vira link
const URL_NO_TEXTO = /https?:\/\/[^\s<>"]+/gi;
// A pontuação que fecha a frase não faz parte do endereço
const PONTUACAO_DO_FIM = /[.,;:!?)\]'"]+$/;

export function pedacosComLinks(texto: string): Pedaco[] {
    const pedacos: Pedaco[] = [];
    let desde = 0;
    for (const achado of texto.matchAll(URL_NO_TEXTO)) {
        const link = achado[0].replace(PONTUACAO_DO_FIM, "");
        if (achado.index > desde) pedacos.push({ texto: texto.slice(desde, achado.index) });
        pedacos.push({ link });
        desde = achado.index + link.length;
    }
    if (desde < texto.length || pedacos.length === 0) pedacos.push({ texto: texto.slice(desde) });
    return pedacos;
}
