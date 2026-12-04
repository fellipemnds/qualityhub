// Os anexos no front (TRD §8): o que a tela confere antes de enviar e como mostra o tamanho. A palavra final sobre o
// tipo é do servidor, pelos primeiros bytes; aqui é só para avisar logo, sem gastar o envio

export const TAMANHO_MAXIMO = 10 * 1024 * 1024;
export const TIPOS_ACEITOS = "image/jpeg,image/png,image/webp,application/pdf";

export function tamanhoNaTela(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

// O motivo de recusar antes de enviar, ou null. O tipo vazio (alguns celulares não o dizem) segue: o servidor confere
export function recusaAntesDeEnviar(arquivo: { size: number; type: string }): string | null {
    if (arquivo.size === 0) return "O arquivo está vazio.";
    if (arquivo.size > TAMANHO_MAXIMO) return `Passa de 10 MB (tem ${tamanhoNaTela(arquivo.size)}).`;
    if (arquivo.type && !TIPOS_ACEITOS.split(",").includes(arquivo.type)) {
        return "Só fotos (JPEG, PNG ou WebP) e PDF.";
    }
    return null;
}
