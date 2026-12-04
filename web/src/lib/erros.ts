import { ROTULO } from "@/lib/rotulos";

// O erro da API (TRD §7.1: { mensagem, error? }) na língua da tela. O 400 da validação vem do Zod, em inglês e com o
// nome técnico do campo; o 409 das guardas já vem em português, com a lista do que falta. Uma função só, para toda
// tela dizer o mesmo do mesmo jeito (a ListaDoQueFalta mostra o resultado)

export type ErroExplicado = { titulo: string; itens: string[] };

// O nome de cada campo na tela. Campo que não estiver aqui aparece com o nome técnico: acrescente-o
const CAMPO: Record<string, string> = {
    titulo: "Título",
    descricao: "Descrição",
    requisitoViolado: "Requisito violado",
    processoAfetado: "Processo afetado",
    setorId: "Setor",
    detectadoEm: "Data de detecção",
    origem: "Origem",
    cliente: "Cliente",
    riscosRevisados: "Riscos revisados",
    mudancasSGQ: "Mudanças no SGQ",
    valor: "Classificação",
    // Só a hipótese tem este campo (o envio da investigação confere todas): o 400 não diz qual delas
    classificacao: "Classificação de uma hipótese",
    justificativa: "Justificativa",
    disposicao: "Disposição",
    executadaEm: "Executada em",
    executadoEm: "Executada em",
    verificadoEm: "Verificada em",
    prazo: "Prazo",
    realProblema: "Real problema",
    causaDireta: "Causa direta",
    causaRaiz: "Causa raiz",
    metodo: "Método",
    conteudo: "Conteúdo",
    investigacaoId: "Investigação",
    evidencia: "Evidência",
    instrucoesVerificacao: "Instruções de verificação",
    diasParaVerificar: "Dias para verificar",
    conclusao: "Conclusão",
    resultado: "Resultado",
    nome: "Nome",
    email: "E-mail",
    senha: "Senha",
    papeis: "Papéis",
    telaInicial: "Tela inicial",
};

const STATUS: Record<number, string> = {
    401: "Sua sessão terminou. Entre de novo.",
    403: "Você não tem permissão para isso.",
    404: "Não encontramos este item. Ele pode ter sido excluído.",
    413: "O arquivo passa do tamanho permitido.",
    429: "Muitas tentativas. Espere um minuto e tente de novo.",
};

type Problema = {
    codigo: string;
    campo: string;
    mensagem: string;
    origem?: string;
    minimo?: number;
    exclusivo?: boolean;
    maximo?: number;
    formato?: string;
};

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const numero = (v: unknown) => (typeof v === "number" ? v : undefined);
const texto = (v: unknown) => (typeof v === "string" ? v : undefined);

// Os dois formatos de 400: o da rota ({ keyword, instancePath, params }) e o do .parse() de um service ({ code, path })
function lerProblema(bruto: Record<string, unknown>): Problema {
    const extra = ehObjeto(bruto.params) ? bruto.params : bruto;
    const caminho = Array.isArray(bruto.path)
        ? bruto.path.map(String)
        : (texto(bruto.instancePath) ?? "").split("/").filter(Boolean);
    return {
        codigo: texto(bruto.keyword) ?? texto(bruto.code) ?? "",
        campo: caminho[0] ?? "",
        mensagem: texto(bruto.message) ?? "",
        origem: texto(extra.origin),
        minimo: numero(extra.minimum),
        exclusivo: extra.inclusive === false,
        maximo: numero(extra.maximum),
        formato: texto(extra.format),
    };
}

function regra(p: Problema): string {
    switch (p.codigo) {
        case "too_small":
            if (p.origem === "array") {
                return p.minimo === 1 ? "escolha pelo menos um" : `escolha pelo menos ${p.minimo}`;
            }
            if (p.origem === "string") {
                return !p.minimo || p.minimo <= 1 ? "é obrigatório" : `precisa ter pelo menos ${p.minimo} caracteres`;
            }
            if (p.minimo === undefined) {
                return "valor pequeno demais";
            }
            // Um id que precisa ser positivo e veio 0: a lista (o setor, por exemplo) ficou sem escolha
            if (p.exclusivo && p.minimo === 0 && p.campo.endsWith("Id")) {
                return "é obrigatório";
            }
            return p.exclusivo ? `precisa ser maior que ${p.minimo}` : `precisa ser pelo menos ${p.minimo}`;
        case "too_big":
            if (p.origem === "string") {
                return `pode ter no máximo ${p.maximo} caracteres`;
            }
            return p.origem === "array" ? `escolha no máximo ${p.maximo}` : `pode ser no máximo ${p.maximo}`;
        case "invalid_type":
            return /received (undefined|null)/.test(p.mensagem) ? "é obrigatório" : "valor inválido";
        case "invalid_value":
            return "escolha uma das opções";
        case "invalid_format":
            return p.formato === "email" ? "e-mail inválido" : "formato inválido";
        case "unrecognized_keys":
            return "campo não reconhecido";
        default:
            return "valor inválido";
    }
}

function itemDoProblema(p: Problema, rotulos: Record<string, string>): string {
    // A regra escrita pelo projeto já diz o campo ("Data de detecção não pode ser no futuro"): vai sozinha
    if (p.codigo === "custom" && p.mensagem) {
        return `${p.mensagem.replace(/\.$/, "")}.`;
    }
    const frase = regra(p).replace(/\.$/, "");
    const campo = p.campo ? (rotulos[p.campo] ?? CAMPO[p.campo] ?? p.campo) : "";
    return campo ? `${campo}: ${frase}.` : `${frase.charAt(0).toUpperCase()}${frase.slice(1)}.`;
}

// Um item da lista do 409, nos três formatos que a API manda: o do checklist das guardas (a mensagem já escrita para a
// tela, com os códigos dos pendentes), um item (RN-43: o código e o tipo) e uma pessoa (RN-44: o nome)
function itemDoConflito(d: Record<string, unknown>): string | undefined {
    const mensagem = texto(d.mensagem);
    if (mensagem) {
        // Os itens que faltam, pelo código: "Falta aprovar o plano…: AC-2026-0003"
        const pendentes = Array.isArray(d.pendentes) ? d.pendentes.filter(ehObjeto) : [];
        const codigos = pendentes.map((p) => texto(p.codigo) ?? "Rascunho");
        return codigos.length > 0 ? `${mensagem}: ${codigos.join(", ")}` : mensagem;
    }
    const tipo = texto(d.tipo);
    if (tipo && tipo in ROTULO.tipo) {
        return `${texto(d.codigo) ?? "Rascunho"} · ${ROTULO.tipo[tipo as keyof typeof ROTULO.tipo]}`;
    }
    return texto(d.nome);
}

// `rotulos` troca o nome de um campo quando a tela o chama de outro jeito (a descrição da ação é "O que será feito")
export function explicarErro(status: number, corpo: unknown, rotulos: Record<string, string> = {}): ErroExplicado {
    const mensagem = ehObjeto(corpo) ? texto(corpo.mensagem) : undefined;
    const detalhes = ehObjeto(corpo) && Array.isArray(corpo.error) ? corpo.error.filter(ehObjeto) : [];

    if (status === 400 && detalhes.length > 0) {
        return { titulo: "Confira os campos:", itens: detalhes.map((d) => itemDoProblema(lerProblema(d), rotulos)) };
    }
    if (status === 409) {
        const itens = detalhes.map(itemDoConflito).filter((m): m is string => Boolean(m));
        return { titulo: mensagem ?? "Não deu para fazer isso agora.", itens };
    }
    if (STATUS[status]) {
        return { titulo: STATUS[status], itens: [] };
    }
    if (status >= 500) {
        return { titulo: "Algo deu errado no servidor. Tente de novo.", itens: [] };
    }
    return { titulo: mensagem && status === 400 ? mensagem : "Não deu certo. Tente de novo.", itens: [] };
}
