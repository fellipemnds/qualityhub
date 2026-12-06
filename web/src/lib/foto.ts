// A foto da pessoa (RN-53, TRD §8): o navegador recorta a área que a pessoa enquadrou e reduz para um quadrado de até
// 512 px em JPEG. O servidor recusa acima de 1024 px e de 1 MB; 512 px em JPEG fica longe dos dois
export const LADO_DA_FOTO = 512;

export type AreaDoRecorte = { x: number; y: number; width: number; height: number };

// W3: a área em pixels da imagem original (a que a react-easy-crop devolve) vira o quadrado de origem e o lado da saída.
// A área já é quadrada (aspecto 1); o arredondamento pode deixar 1 px de diferença, e o menor lado manda
export function desenhoDoRecorte(area: AreaDoRecorte) {
    const ladoDaOrigem = Math.max(1, Math.round(Math.min(area.width, area.height)));
    return {
        x: Math.max(0, Math.round(area.x)),
        y: Math.max(0, Math.round(area.y)),
        ladoDaOrigem,
        lado: Math.min(LADO_DA_FOTO, ladoDaOrigem),
    };
}

// O recorte no canvas, com fundo branco (a PNG transparente não vira preto no JPEG). O createImageBitmap respeita a
// rotação do EXIF, como o <img> que a pessoa viu ao enquadrar
export async function recortarFoto(arquivo: Blob, area: AreaDoRecorte): Promise<Blob> {
    const imagem = await createImageBitmap(arquivo);
    const { x, y, ladoDaOrigem, lado } = desenhoDoRecorte(area);
    const canvas = document.createElement("canvas");
    canvas.width = lado;
    canvas.height = lado;
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("O navegador não conseguiu preparar a foto.");
    contexto.fillStyle = "#ffffff";
    contexto.fillRect(0, 0, lado, lado);
    contexto.drawImage(imagem, x, y, ladoDaOrigem, ladoDaOrigem, 0, 0, lado, lado);
    imagem.close();
    return new Promise((pronto, falhou) =>
        canvas.toBlob(
            (foto) => (foto ? pronto(foto) : falhou(new Error("O navegador não conseguiu preparar a foto."))),
            "image/jpeg",
            0.85,
        ),
    );
}
