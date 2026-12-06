import type { FastifyBaseLogger, FastifyInstance } from "fastify";
import { armazenamento } from "../../compartilhado/armazenamento/armazenamento.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";

// Um arquivo mais novo que isto pode ser de um envio no meio: o disco grava antes do banco (TRD §8.2). Fica para a próxima
const IDADE_MINIMA_MS = 60 * 60 * 1000;

// A limpeza dos órfãos (TRD §10.4, 9.1): apaga o arquivo que nenhum anexo nem foto usa. O contrário, o anexo sem arquivo, só vai
// para o log: apagar o registro por falta do arquivo faria um volume montado errado levar todos os anexos do banco
export async function limparArquivosOrfaos(log: FastifyBaseLogger, agora = new Date()) {
    // O banco antes do disco: o envio que termina entre as duas leituras deixa um arquivo novo demais para sair
    // As fotos das pessoas moram na mesma pasta (C-6): também estão em uso
    const anexos = await prisma.anexo.findMany({ select: { chave: true } });
    const fotos = await prisma.usuario.findMany({ where: { foto: { not: null } }, select: { foto: true } });
    const emUso = new Set([...anexos.map((anexo) => anexo.chave), ...fotos.flatMap((usuario) => usuario.foto ?? [])]);
    const arquivos = await armazenamento.listar();

    const noDisco = new Set(arquivos.map((arquivo) => arquivo.chave));
    const semArquivo = [...emUso].filter((chave) => !noDisco.has(chave));
    if (semArquivo.length > 0) {
        log.warn({ chaves: semArquivo }, "Anexos sem arquivo no disco: confira o volume e o último backup");
    }

    const orfaos = arquivos
        .filter((arquivo) => !emUso.has(arquivo.chave))
        .filter((arquivo) => agora.getTime() - arquivo.modificadoEm.getTime() >= IDADE_MINIMA_MS)
        .map((arquivo) => arquivo.chave);
    // Banco sem anexo nenhum e arquivos antigos no disco: o mais provável é o banco errado (o DATABASE_URL), não lixo
    if (emUso.size === 0 && orfaos.length > 0) {
        log.error(
            { arquivos: orfaos.length },
            "Limpeza de anexos suspensa: o banco não tem anexo e o disco tem arquivos",
        );
        return { apagados: [], semArquivo };
    }

    for (const chave of orfaos) {
        await armazenamento.apagar(chave);
    }
    if (orfaos.length > 0) {
        log.info({ chaves: orfaos }, "Arquivos de anexo sem registro removidos");
    }
    return { apagados: orfaos, semArquivo };
}

// Roda 10 minutos depois de o servidor subir e, daí, uma vez por dia. Diária, e não semanal como dizia o TRD: o deploy
// reinicia o servidor, e um intervalo de uma semana nunca chegaria ao fim com deploys mais frequentes que isso
export function agendarLimpezaDeAnexos(
    app: FastifyInstance,
    primeiraMs = 10 * 60 * 1000,
    intervaloMs = 24 * 60 * 60 * 1000,
) {
    let relogio: NodeJS.Timeout | undefined;
    const rodar = () => {
        limparArquivosOrfaos(app.log).catch((erro) => app.log.error(erro, "A limpeza de anexos falhou"));
        relogio = setTimeout(rodar, intervaloMs).unref();
    };
    app.addHook("onReady", async () => {
        relogio = setTimeout(rodar, primeiraMs).unref();
    });
    app.addHook("onClose", async () => clearTimeout(relogio));
}
