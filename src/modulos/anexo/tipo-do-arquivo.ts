// Os tipos aceitos como anexo (TRD §8.2), reconhecidos pelos primeiros bytes do arquivo: a extensão e o tipo que o
// navegador declara são fáceis de falsificar. Quatro assinaturas fixas, sem biblioteca
export const TipoDeAnexo = {
    JPEG: "image/jpeg",
    PNG: "image/png",
    WEBP: "image/webp",
    PDF: "application/pdf",
} as const;

export type TipoDeAnexo = (typeof TipoDeAnexo)[keyof typeof TipoDeAnexo];

const comeca = (bytes: Uint8Array, assinatura: number[], aPartirDe = 0) =>
    bytes.length >= aPartirDe + assinatura.length && assinatura.every((byte, i) => bytes[aPartirDe + i] === byte);

const ascii = (texto: string) => [...texto].map((letra) => letra.charCodeAt(0));

export function detectarTipoDoArquivo(bytes: Uint8Array): TipoDeAnexo | null {
    if (comeca(bytes, [0xff, 0xd8, 0xff])) return TipoDeAnexo.JPEG;
    if (comeca(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return TipoDeAnexo.PNG;
    // O WebP é um RIFF: "RIFF", 4 bytes de tamanho, "WEBP"
    if (comeca(bytes, ascii("RIFF")) && comeca(bytes, ascii("WEBP"), 8)) return TipoDeAnexo.WEBP;
    if (comeca(bytes, ascii("%PDF-"))) return TipoDeAnexo.PDF;
    return null;
}
