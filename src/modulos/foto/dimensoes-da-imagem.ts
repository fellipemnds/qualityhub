// A largura e a altura de uma imagem, lidas do cabeçalho, sem abrir a imagem (plano C-6 §3, pergunta 2): a foto pequena
// no disco e enorme ao abrir (a imagem-bomba) é recusada antes de qualquer navegador decodificá-la. PNG, JPEG e WebP,
// os três tipos da foto. Cabeçalho cortado ou que não se entende: null
export type Dimensoes = { largura: number; altura: number };

const texto = (bytes: Uint8Array, inicio: number, tamanho: number) =>
    String.fromCharCode(...bytes.subarray(inicio, inicio + tamanho));
// Quem chama confere o tamanho antes de ler: o DataView lança erro fora do limite, e nunca lê lixo
const visao = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const be16 = (b: Uint8Array, i: number) => visao(b).getUint16(i);
const le16 = (b: Uint8Array, i: number) => visao(b).getUint16(i, true);
const le24 = (b: Uint8Array, i: number) => le16(b, i) | (visao(b).getUint8(i + 2) << 16);

function png(b: Uint8Array): Dimensoes | null {
    // A assinatura (8 bytes) e logo o bloco IHDR: tamanho (4), "IHDR" (4), largura (4) e altura (4), big-endian
    if (b.length < 24 || texto(b, 12, 4) !== "IHDR") return null;
    return { largura: visao(b).getUint32(16), altura: visao(b).getUint32(20) };
}

// Os marcadores SOF (início do quadro) do JPEG: C0 a CF, menos C4 (tabela Huffman), C8 (reservado) e CC (aritmética)
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function jpeg(b: Uint8Array): Dimensoes | null {
    // Anda de segmento em segmento (o EXIF vem antes do tamanho) até o SOF: altura e largura, big-endian
    let i = 2;
    while (i + 4 <= b.length) {
        if (b[i] !== 0xff) return null;
        const marcador = visao(b).getUint8(i + 1);
        if (marcador === 0xff) {
            i += 1;
            continue;
        }
        const tamanho = be16(b, i + 2);
        if (SOF.has(marcador)) {
            return i + 9 <= b.length ? { largura: be16(b, i + 7), altura: be16(b, i + 5) } : null;
        }
        if (tamanho < 2) return null;
        i += 2 + tamanho;
    }
    return null;
}

function webp(b: Uint8Array): Dimensoes | null {
    // "RIFF", tamanho, "WEBP" e o primeiro bloco: VP8 (com perda), VP8L (sem perda) ou VP8X (o estendido)
    const bloco = texto(b, 12, 4);
    if (bloco === "VP8 " && b.length >= 30 && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) {
        return { largura: le16(b, 26) & 0x3fff, altura: le16(b, 28) & 0x3fff };
    }
    if (bloco === "VP8L" && b.length >= 25 && b[20] === 0x2f) {
        const bits = visao(b).getUint32(21, true);
        return { largura: (bits & 0x3fff) + 1, altura: ((bits >>> 14) & 0x3fff) + 1 };
    }
    if (bloco === "VP8X" && b.length >= 30) {
        return { largura: le24(b, 24) + 1, altura: le24(b, 27) + 1 };
    }
    return null;
}

export function dimensoesDaImagem(bytes: Uint8Array, tipo: "image/png" | "image/jpeg" | "image/webp") {
    if (tipo === "image/png") return png(bytes);
    if (tipo === "image/jpeg") return jpeg(bytes);
    return webp(bytes);
}
