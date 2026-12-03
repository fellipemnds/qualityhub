// O que falta para publicar uma NC, conferido na tela antes de gravar: sem isso, o Publicar com o formulário vazio
// criava um rascunho vazio só para ouvir a recusa. As regras são as do ncPublicacaoSchema; a API confere de novo
export type CamposDaNovaNC = {
    titulo: string;
    descricao: string;
    detectadoEm: string;
    processoAfetado: string;
    requisitoViolado: string;
    origem: string | null;
    setorId: number | null;
};

export function faltaParaPublicar(campos: CamposDaNovaNC): string[] {
    const falta: string[] = [];
    if (campos.titulo.trim().length < 5) falta.push("Título: pelo menos 5 caracteres.");
    if (campos.descricao.trim().length < 20) falta.push("Descrição: pelo menos 20 caracteres.");
    if (!campos.detectadoEm) falta.push("Detectada em: escolha o dia.");
    if (!campos.origem) falta.push("Origem: escolha uma das opções.");
    if (campos.setorId === null) falta.push("Setor: escolha um.");
    if (!campos.processoAfetado.trim()) falta.push("Processo afetado: é obrigatório.");
    if (!campos.requisitoViolado.trim()) falta.push("Requisito violado: é obrigatório.");
    return falta;
}
