import type {
    BuscarRegistros200ItensItem,
    ListarAnexosDaNC200ItensDaPaginaItem,
    ListarPessoas200ItensDaPaginaItem,
} from "@/api/gerado";
import { nomeDeChamada } from "@/lib/pessoa";
import { ROTULO } from "@/lib/rotulos";

// Uma linha do menu do @ ou do #: o nó que entra no comentário (conteudo.schema.ts, NOS_DE_MENCAO), o id, o que a
// linha mostra e, no item, o tipo (o ícone que o separa dos outros tipos e do anexo)
export type Sugestao = {
    no: "mencaoPessoa" | "mencaoItem" | "mencaoAnexo";
    id: string;
    rotulo: string;
    detalhe: string;
    tipo?: BuscarRegistros200ItensItem["tipo"];
};

// O @: quem comenta, sem o visualizador (o GET /pessoas?mencionavel=true já filtra), com o setor embaixo
export function sugestoesDePessoas(pessoas: ListarPessoas200ItensDaPaginaItem[]): Sugestao[] {
    // Com apelido, o nome completo vai embaixo: é por ele que quem procura reconhece a pessoa
    return pessoas.map((p) => ({
        no: "mencaoPessoa",
        id: p.id,
        rotulo: nomeDeChamada(p),
        detalhe: p.apelido ? `${p.nome} · ${p.setor.nome}` : p.setor.nome,
    }));
}

// A classificação tem por texto o valor (MAIOR), que a tela escreve "Maior"; sem texto, o tipo do item
export function textoDoItem(i: Pick<BuscarRegistros200ItensItem, "tipo" | "texto">): string {
    const texto = i.texto?.trim();
    if (!texto) return ROTULO.tipo[i.tipo];
    return i.tipo === "CLASSIFICACAO" && texto in ROTULO.classificacao
        ? ROTULO.classificacao[texto as keyof typeof ROTULO.classificacao]
        : texto;
}

// O #: os itens com código (spec D-6) e, depois, os anexos desta NC (D-7)
export function sugestoesDeItensEAnexos(
    itens: BuscarRegistros200ItensItem[],
    anexos: ListarAnexosDaNC200ItensDaPaginaItem[],
): Sugestao[] {
    return [
        ...itens
            .filter((i) => i.codigo)
            .map(
                (i): Sugestao => ({
                    no: "mencaoItem",
                    id: i.id,
                    rotulo: i.codigo ?? "",
                    detalhe: textoDoItem(i),
                    tipo: i.tipo,
                }),
            ),
        ...anexos.map((a): Sugestao => ({ no: "mencaoAnexo", id: a.id, rotulo: a.nomeOriginal, detalhe: "Anexo" })),
    ];
}

// As setas andam em volta da lista; sem itens, fica no 0
export function proximoIndice(atual: number, total: number, passo: 1 | -1): number {
    return total === 0 ? 0 : (atual + passo + total) % total;
}
