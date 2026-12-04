import { describe, expect, it } from "vitest";
import { chamar, investigacaoAberta, ncAbertaSemAprovador, perfisDeFora } from "../../../testes/cenarios.js";
import { loginComo } from "../../../testes/fabricas.js";
import { levarAcaoCorretivaAte } from "../../../testes/levar-ate/acao-corretiva.js";
import { levarContencaoAte } from "../../../testes/levar-ate/contencao.js";

const ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000";

const caminhos = (campos: { path: string[] }[]) => campos.map((c) => c.path.join("."));

describe("GET /registros/:id/o-que-falta", () => {
    it("na contenção aberta, os campos que o envio exige e ainda estão vazios", async () => {
        // Prepara: publicada, com aprovador, sem a execução
        const { editor, contencao } = await levarContencaoAte("ABERTO");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/registros/${contencao.id}/o-que-falta`, 200);

        // Confere: os mesmos campos que o submeter recusaria
        expect(resposta).toMatchObject({ acao: "SUBMETER", semAprovador: false, guarda: [] });
        expect(caminhos(resposta.campos)).toEqual(["executadaEm", "disposicao"]);
    });

    it("na investigação aberta sem aprovador, a guarda das hipóteses e os campos do A3", async () => {
        // Prepara: só o real problema, publicada, sem hipótese e sem aprovador (a NC não tem um para herdar)
        const editor = await loginComo("editor");
        const nc = await ncAbertaSemAprovador(editor, "Vazamento de óleo na linha 2");
        const investigacao = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
            realProblema: "Vedação da bomba hidráulica com desgaste prematuro, causando vazamento contínuo de óleo.",
        });
        await chamar(editor, "POST", `/api/investigacoes/${investigacao.id}/publicar`, 200);

        // Chama
        const resposta = await chamar(editor, "GET", `/api/registros/${investigacao.id}/o-que-falta`, 200);

        // Confere: o aprovador, os requisitos da guarda que não passam e os campos do fechamento
        expect(resposta).toMatchObject({ acao: "SUBMETER", semAprovador: true });
        expect(resposta.guarda.map((g: { requisito: string }) => g.requisito)).toEqual(["CAUSA_DIRETA_DEFINIDA"]);
        expect(caminhos(resposta.campos)).toEqual(["metodo", "conteudo", "causaDireta", "causaRaiz"]);
    });

    it("na investigação pronta para o envio, nada falta", async () => {
        // Prepara
        const { visualizador } = await perfisDeFora();
        const { investigacao } = await investigacaoAberta();

        // Chama: quem só lê também vê
        const resposta = await chamar(visualizador, "GET", `/api/registros/${investigacao.id}/o-que-falta`, 200);

        // Confere
        expect(resposta).toEqual({ acao: "SUBMETER", semAprovador: false, guarda: [], campos: [] });
    });

    it("na ação de plano aprovado, o que a execução exige", async () => {
        // Prepara
        const { editor, acao } = await levarAcaoCorretivaAte("PLANO_APROVADO");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/registros/${acao.id}/o-que-falta`, 200);

        // Confere: o finalizar não pede aprovador
        expect(resposta).toMatchObject({ acao: "FINALIZAR_EXECUCAO", semAprovador: false, guarda: [] });
        expect(caminhos(resposta.campos)).toEqual(["executadoEm", "evidencia"]);
    });

    it("em aprovação, não há próximo passo de quem preenche", async () => {
        // Prepara
        const { editor, contencao } = await levarContencaoAte("EM_APROVACAO");

        // Chama e confere
        expect(await chamar(editor, "GET", `/api/registros/${contencao.id}/o-que-falta`, 200)).toEqual({
            acao: null,
            semAprovador: false,
            guarda: [],
            campos: [],
        });
    });

    it("responde 404 quando o item não existe", async () => {
        const editor = await loginComo("editor");

        await chamar(editor, "GET", `/api/registros/${ID_INEXISTENTE}/o-que-falta`, 404);
    });

    it("recusa quem não tem papel de leitura", async () => {
        // Prepara
        const { contencao } = await levarContencaoAte("RASCUNHO");
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", `/api/registros/${contencao.id}/o-que-falta`, 403);
    });
});
