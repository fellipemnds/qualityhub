import { describe, expect, it } from "vitest";

import { detectarTipoDoArquivo } from "./tipo-do-arquivo.js";

const bytes = (...partes: (number[] | string)[]) =>
    Uint8Array.from(partes.flatMap((parte) => (typeof parte === "string" ? [...Buffer.from(parte, "latin1")] : parte)));

// Teste de função pura: os primeiros bytes de cada tipo, e os falsos que só parecem (TRD §8.2)
describe("detectarTipoDoArquivo", () => {
    it.each([
        ["JPEG", bytes([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"],
        ["PNG", bytes([0x89], "PNG\r\n\x1a\n", [0, 0]), "image/png"],
        ["WebP", bytes("RIFF", [0x24, 0, 0, 0], "WEBPVP8 "), "image/webp"],
        ["PDF", bytes("%PDF-1.7\n"), "application/pdf"],
    ])("reconhece o %s pela assinatura", (_nome, conteudo, esperado) => {
        // Chama e confere
        expect(detectarTipoDoArquivo(conteudo)).toBe(esperado);
    });

    it.each([
        ["vazio", bytes()],
        ["texto com nome de foto", bytes("isto não é uma foto.jpg")],
        ["HTML", bytes("<html><script>alert(1)</script>")],
        ["RIFF que não é WebP (um WAV)", bytes("RIFF", [0x24, 0, 0, 0], "WAVEfmt ")],
        ["PNG cortado no meio da assinatura", bytes([0x89], "PNG")],
        ["PDF sem o hífen", bytes("%PDF")],
    ])("recusa o %s", (_nome, conteudo) => {
        // Chama e confere
        expect(detectarTipoDoArquivo(conteudo)).toBeNull();
    });
});
