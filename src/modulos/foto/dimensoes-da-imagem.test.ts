import { describe, expect, it } from "vitest";
import { dimensoesDaImagem } from "./dimensoes-da-imagem.js";

const bytes = (...partes: (number[] | string)[]) =>
    Uint8Array.from(partes.flatMap((parte) => (typeof parte === "string" ? [...Buffer.from(parte, "latin1")] : parte)));
const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const be16 = (n: number) => [(n >>> 8) & 255, n & 255];
const le16 = (n: number) => [n & 255, (n >>> 8) & 255];
const le24 = (n: number) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255];

const PNG = (l: number, a: number) =>
    bytes([0x89], "PNG\r\n\x1a\n", be32(13), "IHDR", be32(l), be32(a), [8, 6, 0, 0, 0]);
// Um SOF com a precisão (1), a altura, a largura e um componente
const sof = (marcador: number, l: number, a: number) => [0xff, marcador, ...be16(11), 8, ...be16(a), ...be16(l), 1];
const webp = (bloco: string, ...dados: number[][]) =>
    bytes("RIFF", [0, 0, 0, 0], "WEBP", bloco, [0, 0, 0, 0], ...dados);

// Teste de função pura, com os bytes montados à mão (plano C-6 §5: D1–D5)
describe("dimensoesDaImagem", () => {
    it("PNG: a largura e a altura do IHDR", () => {
        // Chama e confere
        expect(dimensoesDaImagem(PNG(640, 480), "image/png")).toEqual({ largura: 640, altura: 480 });
    });

    it.each([
        ["baseline (C0)", 0xc0],
        ["progressivo (C2)", 0xc2],
    ])("JPEG %s", (_nome, marcador) => {
        // Prepara: o APP0 antes do quadro, como numa foto comum
        const jpeg = bytes(
            [0xff, 0xd8],
            [0xff, 0xe0, ...be16(16)],
            "JFIF\0",
            new Array(9).fill(0),
            sof(marcador, 800, 600),
        );

        // Chama e confere
        expect(dimensoesDaImagem(jpeg, "image/jpeg")).toEqual({ largura: 800, altura: 600 });
    });

    it("JPEG com o EXIF (e bytes de preenchimento) antes do bloco do tamanho", () => {
        // Prepara: um APP1 grande e um 0xFF a mais antes do SOF
        const exif = [0xff, 0xe1, ...be16(2 + 300), ...new Array(300).fill(7)];
        const jpeg = bytes([0xff, 0xd8], exif, [0xff], sof(0xc0, 4000, 3000));

        // Chama e confere
        expect(dimensoesDaImagem(jpeg, "image/jpeg")).toEqual({ largura: 4000, altura: 3000 });
    });

    it("WebP VP8 (com perda)", () => {
        // Prepara: a marca do quadro (3 bytes), o código de início e o tamanho em 14 bits
        const imagem = webp("VP8 ", [0, 0, 0], [0x9d, 0x01, 0x2a], le16(1024), le16(768));

        // Chama e confere
        expect(dimensoesDaImagem(imagem, "image/webp")).toEqual({ largura: 1024, altura: 768 });
    });

    it("WebP VP8L (sem perda)", () => {
        // Prepara: a assinatura 0x2F e os 28 bits de largura-1 e altura-1
        const bits = (100 - 1) | ((50 - 1) << 14);
        const imagem = webp("VP8L", [0x2f, bits & 255, (bits >>> 8) & 255, (bits >>> 16) & 255, (bits >>> 24) & 255]);

        // Chama e confere
        expect(dimensoesDaImagem(imagem, "image/webp")).toEqual({ largura: 100, altura: 50 });
    });

    it("WebP VP8X (estendido)", () => {
        // Prepara: as opções (4 bytes) e a tela em 24 bits menos um
        const imagem = webp("VP8X", [0, 0, 0, 0], le24(2000 - 1), le24(1500 - 1));

        // Chama e confere
        expect(dimensoesDaImagem(imagem, "image/webp")).toEqual({ largura: 2000, altura: 1500 });
    });

    it.each([
        ["PNG cortado antes da altura", PNG(640, 480).subarray(0, 20), "image/png"],
        ["PNG sem o IHDR", bytes([0x89], "PNG\r\n\x1a\n", be32(13), "IDAT", be32(1), be32(1)), "image/png"],
        ["JPEG cortado no SOF", bytes([0xff, 0xd8], sof(0xc0, 800, 600)).subarray(0, 8), "image/jpeg"],
        ["JPEG sem o quadro", bytes([0xff, 0xd8], [0xff, 0xe0, ...be16(4), 0, 0]), "image/jpeg"],
        ["JPEG com lixo no lugar do marcador", bytes([0xff, 0xd8], [0x00, 0x11, 0x22, 0x33]), "image/jpeg"],
        ["JPEG com tamanho de segmento impossível", bytes([0xff, 0xd8], [0xff, 0xe0, 0, 1, 0]), "image/jpeg"],
        ["WebP VP8 cortado", webp("VP8 ", [0, 0, 0], [0x9d, 0x01, 0x2a]), "image/webp"],
        ["WebP VP8L sem a assinatura", webp("VP8L", [0, 1, 2, 3, 4]), "image/webp"],
        ["WebP de bloco desconhecido", webp("ALPH", new Array(20).fill(0)), "image/webp"],
    ] as const)("%s: null", (_nome, conteudo, tipo) => {
        // Chama e confere
        expect(dimensoesDaImagem(conteudo, tipo)).toBeNull();
    });
});
