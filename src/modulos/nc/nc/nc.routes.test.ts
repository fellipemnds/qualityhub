import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../../../app.js";
import { prisma } from "../../../compartilhado/prisma/cliente.js";
import { cicloVidaService } from "../../../compartilhado/registro/ciclo-vida.service.js";
import {
    chamar,
    classificarNC,
    concluirVerificacao,
    daquiA,
    diaDaquiA,
    executarAcao,
    fecharNC,
    investigacaoAberta,
    ncAbertaSemAprovador,
    ncProntaParaFechar,
    ncPublicada,
    pausarNoMeio,
    perfisDeFora,
    statusDe,
} from "../../../testes/cenarios.js";
import { loginComo } from "../../../testes/fabricas.js";
import { levarAcaoCorretivaAte } from "../../../testes/levar-ate/acao-corretiva.js";
import { levarInvestigacaoAte } from "../../../testes/levar-ate/investigacao.js";
import { levarNCAte } from "../../../testes/levar-ate/nc.js";
import { levarVerificacaoAte } from "../../../testes/levar-ate/verificacao.js";
import { EtapaNC } from "./calcular-etapa.js";

const ID_INEXISTENTE = "00000000-0000-0000-0000-000000000000";

// Os campos do envio, que o colaborador preenche quando os filhos estão atendidos
const CAMPOS_DO_ENVIO = {
    riscosRevisados: "Risco de contaminação reavaliado, mitigado pela troca do material de vedação.",
    mudancasSGQ: "Procedimento PO-07 será atualizado para especificar o material de vedação compatível.",
};

afterEach(() => {
    vi.useRealTimers();
});

describe("POST /nc", () => {
    it("cria um rascunho de nc em nome do editor", async () => {
        // Prepara
        const { autenticacao, usuario } = await loginComo("editor");
        const titulo = "NC de testes";

        // Chama
        const resultado = await app.inject({
            method: "POST",
            url: "/api/nc",
            headers: autenticacao,
            body: { titulo },
        });

        // Confere
        expect(resultado.statusCode).toBe(201);
        expect(resultado.json()).toMatchObject({
            tipo: "NAO_CONFORMIDADE",
            estado: "RASCUNHO",
            titulo,
            criadoPorId: usuario.id,
        });
    });

    it("recusa título com menos de 5 caracteres", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "POST", "/api/nc", 400, { titulo: "NC" });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/titulo" })]),
        });
    });

    it("responde 404 quando o setor não existe, e não 500 (L6)", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "POST", "/api/nc", 404, { titulo: "NC de testes", setorId: 999999 });

        // Confere
        expect(resposta).toEqual({ mensagem: "O setor não existe ou não foi encontrado." });
    });

    it("recusa o setor como texto: o número vem como número (L6)", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "POST", "/api/nc", 400, {
            titulo: "NC de testes",
            setorId: String(editor.usuario.setorId),
        });

        // Confere
        expect(resposta).toMatchObject({
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/setorId" })]),
        });
    });

    it("recusa data de detecção com hora: dia de calendário é AAAA-MM-DD (TRD §6)", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "POST", "/api/nc", 400, {
            titulo: "NC de testes",
            detectadoEm: "2026-09-10T10:00:00.000Z",
        });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/detectadoEm" })]),
        });
    });

    it("recusa data de detecção no futuro", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "POST", "/api/nc", 400, {
            titulo: "NC de testes",
            detectadoEm: diaDaquiA(1),
        });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/detectadoEm" })]),
        });
    });

    it("recusa detecção amanhã em São Paulo, mesmo quando em UTC já é amanhã (B11)", async () => {
        // Prepara: 30/09 às 22h em Brasília, que já é 01/10 em UTC
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime("2026-09-30T22:00:00-03:00");
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "POST", "/api/nc", 400, {
            titulo: "NC de testes",
            detectadoEm: "2026-10-01",
        });

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/detectadoEm" })]),
        });
    });

    it("cria uma nc depois do servidor ativado há muito tempo (B9)", async () => {
        // Prepara
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(daquiA(3));
        const editor = await loginComo("editor");

        // Chama
        const ontem = diaDaquiA(-1);
        const resposta = await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC de testes", detectadoEm: ontem });

        // Confere
        expect(resposta).toMatchObject({ estado: "RASCUNHO", detectadoEm: ontem });
    });
});

// A guarda de fechamento (RN-21, esquema §4.3) responde com a lista do que falta: só os itens não atendidos
describe("POST /nc/:id/submeter", () => {
    it("recusa enquanto não há classificação fechada, com a lista do que falta (RN-21)", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 409);

        // Confere: o que está atendido (contenções, aprovador) não vem na lista
        expect(resposta.mensagem).toEqual(expect.any(String));
        expect(resposta.error.map((item: { requisito: string }) => item.requisito)).toEqual([
            "CLASSIFICACAO_FECHADA",
            "INVESTIGACOES_FECHADAS",
            "RISCOS_REVISADOS",
            "MUDANCAS_SGQ",
        ]);
    });

    it("recusa sem os campos do envio, com os filhos atendidos (RN-21)", async () => {
        // Prepara
        const { editor, nc } = await ncProntaParaFechar();

        // Chama
        const resposta = await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 409);

        // Confere
        expect(resposta.error).toMatchObject([
            { requisito: "RISCOS_REVISADOS", grupo: "ENVIO", atendido: false },
            { requisito: "MUDANCAS_SGQ", grupo: "ENVIO", atendido: false },
        ]);
    });

    it("recusa com uma investigação fechada e outra aberta (RN-21)", async () => {
        // Prepara: a NC pronta, com o envio preenchido, e uma segunda investigação ainda aberta
        const { editor, nc } = await ncProntaParaFechar();
        await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, CAMPOS_DO_ENVIO);
        const outra = await chamar(editor, "POST", `/api/nc/${nc.id}/investigacoes`, 201, {
            realProblema: "Ruído anormal no redutor da esteira, percebido na mesma inspeção da linha 2.",
        });
        const publicada = await chamar(editor, "POST", `/api/investigacoes/${outra.id}/publicar`, 200);

        // Chama
        const resposta = await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 409);

        // Confere: a aberta aparece com o código, para a tela apontar o que resolve
        expect(resposta.error).toEqual([
            expect.objectContaining({
                requisito: "INVESTIGACOES_FECHADAS",
                atendido: false,
                pendentes: [{ id: outra.id, codigo: publicada.codigo }],
            }),
        ]);
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ estado: "ABERTO" });
    });

    // O envio lê os filhos e, antes de gravar, uma investigação nova é criada: sem a trava da linha da NC, as duas
    // passavam, e a NC ia para a aprovação com um filho em rascunho, por fora da guarda (B29)
    it("criar um filho no meio do envio: o filho espera o envio e é recusado (RN-21, RN-51, B29)", async () => {
        // Prepara
        const { editor, nc } = await ncProntaParaFechar();
        await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, CAMPOS_DO_ENVIO);
        const pausa = pausarNoMeio(cicloVidaService, "submeter", () =>
            statusDe(editor, "POST", `/api/nc/${nc.id}/investigacoes`, {
                realProblema: "Ruído anormal no redutor da esteira, percebido na mesma inspeção da linha 2.",
            }),
        );

        // Chama
        await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 200);

        // Confere
        expect(await pausa.outra()).toBe(409);
        expect(await prisma.investigacao.count({ where: { naoConformidadeId: nc.id } })).toBe(1);
    });

    // A investigação pode concluir sem ação corretiva, e a NC não confere as ações (PRD Q17)
    it("fecha a NC sem nenhuma ação corretiva (RN-21)", async () => {
        // Prepara: investigação fechada sem ações, classificação fechada, nenhuma contenção
        const cenario = await levarInvestigacaoAte("FECHADO");
        const { editor, aprovador, nc } = cenario;
        await classificarNC(cenario);
        await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, CAMPOS_DO_ENVIO);

        // Chama
        await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 200);
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/decidir`, 200, { decisao: "APROVADO" });

        // Confere
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ estado: "FECHADO" });
        expect(
            (await chamar(editor, "GET", `/api/acoes-corretivas?naoConformidadeId=${nc.id}`, 200)).itensDaPagina,
        ).toEqual([]);
    });
});

// A mesma guarda do submeter, só para ler: a tela mostra o checklist sem tentar submeter (TRD §5, lacuna L6)
describe("GET /nc/:id/checklist-fechamento", () => {
    it("a guarda vê todas as contenções, não só uma página da lista (L4)", async () => {
        // Prepara: mais contenções pendentes (em rascunho) do que cabem numa página da lista (20)
        const { editor, nc } = await ncPublicada();
        for (let n = 1; n <= 25; n++) {
            await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
                descricao: `Contenção pendente número ${n}.`,
            });
        }

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}/checklist-fechamento`, 200);

        // Confere: as 25 aparecem como pendentes; paginada, a guarda deixaria a 21ª em diante escapar
        const contencoes = resposta.find((item: { requisito: string }) => item.requisito === "CONTENCOES_RESOLVIDAS");
        expect(contencoes).toMatchObject({ atendido: false });
        expect(contencoes.pendentes).toHaveLength(25);
    });

    it("devolve os seis requisitos, atendidos ou não, na ordem", async () => {
        // Prepara: só a NC publicada, com aprovador
        const { nc } = await ncPublicada();
        const { visualizador } = await perfisDeFora();

        // Chama
        const resposta = await chamar(visualizador, "GET", `/api/nc/${nc.id}/checklist-fechamento`, 200);

        // Confere
        expect(resposta).toMatchObject([
            { requisito: "CLASSIFICACAO_FECHADA", grupo: "FILHOS", atendido: false },
            { requisito: "INVESTIGACOES_FECHADAS", grupo: "FILHOS", atendido: false },
            { requisito: "CONTENCOES_RESOLVIDAS", grupo: "FILHOS", atendido: true },
            { requisito: "RISCOS_REVISADOS", grupo: "ENVIO", atendido: false },
            { requisito: "MUDANCAS_SGQ", grupo: "ENVIO", atendido: false },
            { requisito: "APROVADOR_DEFINIDO", grupo: "ENVIO", atendido: true },
        ]);
    });

    it("responde 404 quando a NC não existe", async () => {
        const editor = await loginComo("editor");

        await chamar(editor, "GET", `/api/nc/${ID_INEXISTENTE}/checklist-fechamento`, 404);
    });

    it("recusa quem não tem papel de leitura", async () => {
        // Prepara
        const { nc } = await ncPublicada();
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", `/api/nc/${nc.id}/checklist-fechamento`, 403);
    });
});

describe("GET /nc/:id/historico", () => {
    it("o que aconteceu na NC e nos filhos, do mais novo ao mais antigo, com quem fez", async () => {
        // Prepara: a NC publicada com aprovador, uma contenção ainda rascunho e outra NC, que não entra
        const { editor, gerente, nc } = await ncPublicada();
        const contencao = await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Linha 2 parada e peças segregadas para inspeção.",
        });
        await ncAbertaSemAprovador(editor, "Outra NC, que não entra no histórico");

        // Chama
        const { itensDaPagina: resposta, proximoCursor } = await chamar(
            editor,
            "GET",
            `/api/nc/${nc.id}/historico`,
            200,
        );

        // Confere: tudo numa página; a contenção primeiro (a mais nova), sem código porque é rascunho; a NC desde o rascunho
        expect(resposta[0]).toMatchObject({
            acao: "CRIAR_RASCUNHO",
            tipo: "CONTENCAO",
            registroId: contencao.id,
            codigo: null,
            pessoa: { id: editor.usuario.id, nome: editor.usuario.nome, apelido: null, foto: null },
        });
        const daNC = resposta.filter((linha: { registroId: string }) => linha.registroId === nc.id);
        expect(daNC.map((linha: { acao: string }) => linha.acao)).toEqual([
            "DEFINIR_APROVADOR",
            "PUBLICAR",
            "EDITAR",
            "CRIAR_RASCUNHO",
        ]);
        expect(daNC[0]).toMatchObject({
            tipo: "NAO_CONFORMIDADE",
            codigo: expect.stringMatching(/^NC-/),
            pessoa: { id: gerente.usuario.id, nome: gerente.usuario.nome, apelido: null, foto: null },
        });
        expect(resposta).toHaveLength(daNC.length + 1);
        expect(proximoCursor).toBeNull();
    });

    it("as verificações entram pelas ações (elas não apontam para a NC)", async () => {
        // Prepara: a verificação nasce da execução da ação
        const { editor, nc, verificacao } = await levarVerificacaoAte("ABERTO");

        // Chama
        const { itensDaPagina } = await chamar(editor, "GET", `/api/nc/${nc.id}/historico?limit=100`, 200);

        // Confere
        expect(itensDaPagina).toContainEqual(
            expect.objectContaining({ tipo: "VERIFICACAO", registroId: verificacao.id, acao: "GERAR_VERIFICACAO" }),
        );
    });

    it("em páginas: o cursor continua de onde a anterior parou, sem repetir", async () => {
        // Prepara: a NC tem quatro linhas (rascunho, edição, publicação e aprovador)
        const { editor, nc } = await ncPublicada();

        // Chama
        const primeira = await chamar(editor, "GET", `/api/nc/${nc.id}/historico?limit=3`, 200);
        const segunda = await chamar(
            editor,
            "GET",
            `/api/nc/${nc.id}/historico?limit=3&cursor=${primeira.proximoCursor}`,
            200,
        );

        // Confere
        expect(primeira.itensDaPagina.map((l: { acao: string }) => l.acao)).toEqual([
            "DEFINIR_APROVADOR",
            "PUBLICAR",
            "EDITAR",
        ]);
        expect(segunda).toMatchObject({ itensDaPagina: [{ acao: "CRIAR_RASCUNHO" }], proximoCursor: null });
    });

    it("recusa quem não tem papel de leitura", async () => {
        // Prepara
        const { nc } = await ncPublicada();
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", `/api/nc/${nc.id}/historico`, 403);
    });
});

describe("PATCH /nc/:id", () => {
    it("recusa um campo desconhecido, em vez de responder 200 sem mudar nada (L4)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("ABERTO");

        // Chama: "titlo" no lugar de "titulo"
        const resposta = await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 400, {
            titlo: "Título com erro de digitação",
        });

        // Confere
        expect(resposta).toMatchObject({ mensagem: "Dados inválidos" });
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ titulo: nc.titulo });
    });

    it("aceita a descrição no teto, 5.000 caracteres, e recusa um a mais (L4)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("ABERTO");

        // Chama e confere: no teto passa, um a mais é erro de campo
        await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, { descricao: "a".repeat(5000) });
        const resposta = await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 400, { descricao: "a".repeat(5001) });
        expect(resposta).toMatchObject({
            error: expect.arrayContaining([expect.objectContaining({ instancePath: "/descricao" })]),
        });
    });

    it("responde 404 quando o setor não existe, e o setor da NC não muda (L6)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("ABERTO");
        const antes = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Chama
        const resposta = await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 404, { setorId: 999999 });

        // Confere
        expect(resposta).toEqual({ mensagem: "O setor não existe ou não foi encontrado." });
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ setorId: antes.setorId });
    });

    it("null apaga a data de detecção, e não grava 01/01/1970 (B14)", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const nc = await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC de testes", detectadoEm: "2026-09-10" });

        // Chama
        const resposta = await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, { detectadoEm: null });

        // Confere
        expect(resposta).toMatchObject({ detectadoEm: null });
    });

    it("devolve a NC inteira, com estado e código, como as outras rotas (D1)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("ABERTO");

        // Chama
        const resposta = await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, { titulo: "Título editado na A5" });

        // Confere
        expect(resposta).toMatchObject({
            titulo: "Título editado na A5",
            estado: "ABERTO",
            codigo: expect.any(String),
        });
    });
});

describe("GET /nc, os filtros da T-04 (B4)", () => {
    const codigos = (resposta: { itensDaPagina: { codigo: string | null }[] }) =>
        resposta.itensDaPagina.map((nc) => nc.codigo);

    it("busca por palavra do título, sem diferença de maiúsculas, e por pedaço do código", async () => {
        // Prepara: "Vazamento de óleo na linha 2" e uma segunda NC
        const { editor, nc } = await ncPublicada();
        const outra = await ncAbertaSemAprovador(editor, "Rebarba na peça usinada");
        const { codigo } = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Chama e confere
        expect(codigos(await chamar(editor, "GET", "/api/nc?busca=VAZAMENTO", 200))).toEqual([codigo]);
        expect(codigos(await chamar(editor, "GET", `/api/nc?busca=${outra.codigo.slice(-4)}`, 200))).toEqual([
            outra.codigo,
        ]);
        expect(codigos(await chamar(editor, "GET", "/api/nc?busca=inexistente", 200))).toEqual([]);
    });

    it("filtra pelo setor", async () => {
        // Prepara: a segunda NC passa para outro setor
        const { editor, nc } = await ncPublicada();
        const outra = await ncAbertaSemAprovador(editor, "Rebarba na peça usinada");
        const setor = await prisma.setor.create({ data: { nome: "Usinagem" } });
        await prisma.naoConformidade.update({ where: { id: outra.id }, data: { setorId: setor.id } });

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc?setorId=${setor.id}`, 200);

        // Confere
        expect(codigos(resposta)).toEqual([outra.codigo]);
        expect(resposta.itensDaPagina.map((item: { id: string }) => item.id)).not.toContain(nc.id);
    });

    it("sem aprovador: só a NC publicada que ainda não tem um, a regra da triagem", async () => {
        // Prepara: a do ncPublicada tem aprovador; a segunda, não; o rascunho também não, mas não é triagem
        const { editor } = await ncPublicada();
        const outra = await ncAbertaSemAprovador(editor, "Rebarba na peça usinada");
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });

        // Chama e confere
        expect(codigos(await chamar(editor, "GET", "/api/nc?semAprovador=true", 200))).toEqual([outra.codigo]);
    });

    it("em andamento: só as publicadas e ainda não terminadas, a regra do 'abertas' (a coluna Suas NCs da T-03)", async () => {
        // Prepara: uma aberta, um rascunho e uma em aprovação (direto no banco: o filtro só olha o estado)
        const { editor, nc } = await ncPublicada();
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });
        const { id: pronta } = await ncAbertaSemAprovador(editor, "Rebarba na peça usinada");
        await prisma.registro.update({ where: { id: pronta }, data: { estado: "EM_APROVACAO" } });

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc?emAndamento=true", 200);
        const soAbertas = await chamar(editor, "GET", "/api/nc?emAndamento=true&estado=ABERTO", 200);

        // Confere
        expect(resposta.itensDaPagina.map((item: { id: string }) => item.id).sort()).toEqual([nc.id, pronta].sort());
        expect(soAbertas.itensDaPagina.map((item: { id: string }) => item.id)).toEqual([nc.id]);
    });

    it("publicada: aberta, em aprovação ou fechada, sem o rascunho e a cancelada (o recorte dos relatórios, C-5 5.4)", async () => {
        // Prepara: uma aberta, uma fechada (direto no banco: o filtro só olha o estado), um rascunho e uma cancelada
        const { editor, gerente, nc } = await ncPublicada();
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });
        const { id: fechada } = await ncAbertaSemAprovador(editor, "Rebarba na peça usinada");
        await prisma.registro.update({ where: { id: fechada }, data: { estado: "FECHADO" } });
        const cancelada = await ncAbertaSemAprovador(editor, "NC que vai ser cancelada");
        await chamar(gerente, "POST", `/api/nc/${cancelada.id}/cancelar`, 200, { motivo: "Duplicada." });

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc?publicada=true", 200);
        const contagens = await chamar(editor, "GET", "/api/nc/contagens?publicada=true", 200);

        // Confere
        expect(resposta.itensDaPagina.map((item: { id: string }) => item.id).sort()).toEqual([nc.id, fechada].sort());
        expect(contagens.visoes.todas).toBe(2);
    });

    it("vencido: a NC com uma ação em aberto de prazo passado, a mesma regra do indicador", async () => {
        // Prepara: a ação aberta, com o prazo de ontem; e uma NC sem ação
        const { editor, nc, acao } = await levarAcaoCorretivaAte("ABERTO");
        await prisma.acaoCorretiva.update({
            where: { id: acao.id },
            data: { prazo: new Date(`${diaDaquiA(-1)}T00:00:00.000Z`) },
        });
        await ncAbertaSemAprovador(editor, "Rebarba na peça usinada");

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc?vencido=true", 200);

        // Confere
        expect(resposta.itensDaPagina.map((item: { id: string }) => item.id)).toEqual([nc.id]);
        expect(resposta.itensDaPagina[0]).toMatchObject({ indicadores: { prazoVencido: true } });
    });

    it("vencido: também pela verificação, e o prazo de hoje ainda não venceu", async () => {
        // Prepara: a verificação nasce com prazo; primeiro hoje, depois ontem
        const cenario = await fecharNC();
        const { verificacao } = await executarAcao(cenario);
        const prazo = (dias: number) =>
            prisma.verificacao.update({
                where: { id: verificacao.id },
                data: { prazo: new Date(`${diaDaquiA(dias)}T00:00:00.000Z`) },
            });

        // Chama e confere
        await prazo(0);
        expect(codigos(await chamar(cenario.editor, "GET", "/api/nc?vencido=true", 200))).toEqual([]);
        await prazo(-1);
        expect(
            (await chamar(cenario.editor, "GET", "/api/nc?vencido=true", 200)).itensDaPagina.map(
                (item: { id: string }) => item.id,
            ),
        ).toEqual([cenario.nc.id]);
    });
});

describe("GET /nc/contagens", () => {
    it("conta as três visões com os filtros da lista, e a frase do topo sem eles", async () => {
        // Prepara: uma NC com ação vencida, uma aberta sem aprovador e um rascunho
        const { editor, acao } = await levarAcaoCorretivaAte("ABERTO");
        await prisma.acaoCorretiva.update({
            where: { id: acao.id },
            data: { prazo: new Date(`${diaDaquiA(-1)}T00:00:00.000Z`) },
        });
        await ncAbertaSemAprovador(editor, "Rebarba na peça usinada");
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });
        const quantas = async (filtros: string) =>
            (await chamar(editor, "GET", `/api/nc?${filtros}`, 200)).itensDaPagina.length;
        const minhas = await quantas("minhas=true");
        const minhasComBusca = await quantas("minhas=true&busca=rebarba");

        // Chama
        const todas = await chamar(editor, "GET", "/api/nc/contagens", 200);
        const comBusca = await chamar(editor, "GET", "/api/nc/contagens?busca=rebarba", 200);

        // Confere: as visões contam o mesmo que a lista; as abertas e as vencidas do topo não mudam com a busca
        expect(todas).toEqual({ visoes: { todas: 3, minhas, vencidas: 1 }, abertas: 2, comPrazoVencido: 1 });
        expect(comBusca).toEqual({
            visoes: { todas: 1, minhas: minhasComBusca, vencidas: 0 },
            abertas: 2,
            comPrazoVencido: 1,
        });
    });

    it("recusa quem não tem papel de leitura", async () => {
        // Prepara
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", "/api/nc/contagens", 403);
    });
});

describe("GET /nc/contagens-por-etapa", () => {
    it("conta cada etapa com os filtros e a visão; a etapa filtrada zera as outras", async () => {
        // Prepara: uma NC aguardando classificação e um rascunho
        const { editor } = await ncPublicada();
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });
        const zeradas = Object.fromEntries(Object.values(EtapaNC).map((etapa) => [etapa, 0]));

        // Chama
        const todas = await chamar(editor, "GET", "/api/nc/contagens-por-etapa", 200);
        const soRascunho = await chamar(editor, "GET", "/api/nc/contagens-por-etapa?etapa=RASCUNHO", 200);
        const vencidas = await chamar(editor, "GET", "/api/nc/contagens-por-etapa?vencido=true", 200);

        // Confere
        expect(todas).toEqual({ ...zeradas, RASCUNHO: 1, AGUARDANDO_CLASSIFICACAO: 1 });
        expect(soRascunho).toEqual({ ...zeradas, RASCUNHO: 1 });
        expect(vencidas).toEqual(zeradas);
    });

    it("recusa quem não tem papel de leitura", async () => {
        // Prepara
        const { semPapel } = await perfisDeFora();

        // Chama e confere
        await chamar(semPapel, "GET", "/api/nc/contagens-por-etapa", 403);
    });
});

describe("GET /nc?etapa: o filtro diz o mesmo que a etapa calculada (3.3)", () => {
    // A regra da etapa está em dois lugares: no calcularEtapa e, para o filtro, no banco. Esta conferência é a trava:
    // para cada uma das nove etapas, o filtro devolve exatamente as NCs em que a lista calcula aquela etapa. E as
    // etapas do cenário são as esperadas, para provar que ele chegou aonde devia
    async function conferirFiltroDeEtapa(quem: Awaited<ReturnType<typeof loginComo>>, esperadas: string[]) {
        const todas: { id: string; etapa: string }[] = (await chamar(quem, "GET", "/api/nc?limit=100", 200))
            .itensDaPagina;
        expect([...new Set(todas.map((nc) => nc.etapa))].sort()).toEqual([...esperadas].sort());
        for (const etapa of Object.values(EtapaNC)) {
            const filtradas = (await chamar(quem, "GET", `/api/nc?etapa=${etapa}&limit=100`, 200)).itensDaPagina;
            expect(
                filtradas.map((nc: { id: string }) => nc.id),
                etapa,
            ).toEqual(todas.filter((nc) => nc.etapa === etapa).map((nc) => nc.id));
        }
    }

    it("o rascunho e a publicada sem classificação", async () => {
        const { editor } = await ncPublicada();
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });

        await conferirFiltroDeEtapa(editor, ["RASCUNHO", "AGUARDANDO_CLASSIFICACAO"]);
    });

    it("em investigação", async () => {
        const cenario = await investigacaoAberta();
        await classificarNC(cenario);

        await conferirFiltroDeEtapa(cenario.editor, ["EM_INVESTIGACAO"]);
    });

    it("pronta, depois aguardando contenção", async () => {
        const { editor, nc } = await ncProntaParaFechar();
        await conferirFiltroDeEtapa(editor, ["PRONTA_PARA_FECHAMENTO"]);

        const contencao = await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Separar as peças da linha 2 para inspeção.",
        });
        await chamar(editor, "POST", `/api/contencoes/${contencao.id}/publicar`, 200);
        await conferirFiltroDeEtapa(editor, ["AGUARDANDO_CONTENCAO"]);
    });

    it("do envio à conclusão: aguardando aprovação, ação em execução, em verificação e concluída", async () => {
        const cenario = await ncProntaParaFechar();
        const { editor, aprovador, nc } = cenario;
        await chamar(editor, "PATCH", `/api/nc/${nc.id}`, 200, CAMPOS_DO_ENVIO);
        await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 200);
        await conferirFiltroDeEtapa(editor, ["AGUARDANDO_APROVACAO_FECHAMENTO"]);

        await chamar(aprovador, "POST", `/api/nc/${nc.id}/decidir`, 200, { decisao: "APROVADO" });
        await conferirFiltroDeEtapa(editor, ["FECHADA_ACAO_EM_EXECUCAO"]);

        const { verificacao } = await executarAcao(cenario);
        await conferirFiltroDeEtapa(editor, ["FECHADA_EM_VERIFICACAO"]);

        await concluirVerificacao(cenario, verificacao.id, "EFICAZ");
        await conferirFiltroDeEtapa(editor, ["CONCLUIDA"]);
    });
});

describe("GET /nc", () => {
    it("filtra por estado", async () => {
        // Prepara (a NC do ncPublicada está ABERTA; a segunda fica em rascunho)
        const { editor, nc } = await ncPublicada();
        await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc?estado=ABERTO", 200);

        // Confere
        expect(resposta.itensDaPagina.map((item: { id: string }) => item.id)).toEqual([nc.id]);
    });

    it("os itens da lista trazem a data de detecção como dia, sem hora (B22)", async () => {
        // Prepara: o ncPublicada cria a NC com detectadoEm "2026-09-10"
        const { editor } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc", 200);

        // Confere
        expect(resposta.itensDaPagina[0].detectadoEm).toBe("2026-09-10");
    });

    // A coluna "Com quem" da T-04 (506:65287): os responsáveis, sem o aprovador. E o nome do setor vem no item (B39):
    // a lista não precisa pedir os setores, que só o ADMIN vê todos
    it("traz o setor e os responsáveis de cada NC, sem o aprovador", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc", 200);

        // Confere
        expect(resposta.itensDaPagina).toEqual([
            expect.objectContaining({
                id: nc.id,
                setor: { id: editor.usuario.setorId, nome: "Qualidade" },
                responsaveis: [{ id: editor.usuario.id, nome: editor.usuario.nome, apelido: null, foto: null }],
            }),
        ]);
    });

    it("o setor desativado continua com o nome na lista (B39)", async () => {
        // Prepara: desativado direto no banco; pela rota, o setor com pessoas ativas não se desativa (RN-44)
        const { editor } = await ncPublicada();
        await prisma.setor.update({ where: { id: editor.usuario.setorId }, data: { desativadoEm: new Date() } });

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc", 200);

        // Confere
        expect(resposta.itensDaPagina[0].setor).toEqual({ id: editor.usuario.setorId, nome: "Qualidade" });
    });
});

describe("GET /nc/:id", () => {
    it("o último motivo de reprovação é null quando a NC nunca foi decidida (L7)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("EM_APROVACAO");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Confere
        expect(resposta).toMatchObject({ ultimoMotivoReprovacao: null });
    });

    it("traz o motivo da última reprovação, para o colaborador saber o que corrigir (L7)", async () => {
        // Prepara
        const { editor, aprovador, nc } = await levarNCAte("EM_APROVACAO");
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/decidir`, 200, {
            decisao: "REPROVADO",
            motivo: "Faltou revisar os riscos da linha 3.",
        });

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Confere
        expect(resposta).toMatchObject({
            estado: "ABERTO",
            ultimoMotivoReprovacao: "Faltou revisar os riscos da linha 3.",
        });
    });

    it("depois de reprovada e aprovada, o motivo volta a null: a última decisão é a que vale (L7)", async () => {
        // Prepara
        const { editor, aprovador, nc } = await levarNCAte("EM_APROVACAO");
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/decidir`, 200, {
            decisao: "REPROVADO",
            motivo: "Faltou revisar os riscos da linha 3.",
        });
        await chamar(editor, "POST", `/api/nc/${nc.id}/submeter`, 200);
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/decidir`, 200, { decisao: "APROVADO" });

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Confere
        expect(resposta).toMatchObject({ estado: "FECHADO", ultimoMotivoReprovacao: null });
    });

    it("devolve a data de detecção como dia, sem hora (B22)", async () => {
        // Prepara: o levarNCAte cria a NC com detectadoEm "2026-09-10"
        const { editor, nc } = await levarNCAte("RASCUNHO");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Confere
        expect(resposta.detectadoEm).toBe("2026-09-10");
    });

    it("não expõe o portaoAtual, detalhe interno do ciclo de vida (D2)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("RASCUNHO");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Confere
        expect(resposta.id).toBe(nc.id);
        expect(resposta).not.toHaveProperty("portaoAtual");
    });

    it("responde 404 só com a mensagem quando a NC não existe", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "GET", `/api/nc/${ID_INEXISTENTE}`, 404);

        // Confere
        expect(resposta).toEqual({ mensagem: "Item não encontrado." });
    });

    it("responde 400 com a lista do que está inválido quando o id não é UUID", async () => {
        // Prepara
        const editor = await loginComo("editor");

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc/nao-e-uuid", 400);

        // Confere
        expect(resposta).toMatchObject({ mensagem: "Dados inválidos", error: expect.any(Array) });
    });

    it("o visualizador lê a NC", async () => {
        // Prepara
        const { nc } = await ncPublicada();
        const { visualizador } = await perfisDeFora();

        // Chama
        const resposta = await chamar(visualizador, "GET", `/api/nc/${nc.id}`, 200);

        // Confere
        expect(resposta).toMatchObject({ id: nc.id, estado: "ABERTO" });
    });
});

describe("DELETE /nc/:id", () => {
    it("exclui o rascunho de verdade (RN-09)", async () => {
        // Prepara
        const editor = await loginComo("editor");
        const nc = await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que vai ser excluída" });

        // Chama
        await chamar(editor, "DELETE", `/api/nc/${nc.id}`, 204);

        // Confere
        await chamar(editor, "GET", `/api/nc/${nc.id}`, 404);
    });

    it("responde 404 quando a NC não existe", async () => {
        const editor = await loginComo("editor");

        await chamar(editor, "DELETE", `/api/nc/${ID_INEXISTENTE}`, 404);
    });
});

describe("POST /nc/:id/publicar", () => {
    it("devolve a NC publicada com a data de detecção como dia, sem hora (B22)", async () => {
        // Prepara: o levarNCAte cria o rascunho com detectadoEm "2026-09-10" e o aprovador já designado
        const { editor, nc } = await levarNCAte("RASCUNHO");

        // Chama
        const resposta = await chamar(editor, "POST", `/api/nc/${nc.id}/publicar`, 200);

        // Confere
        expect(resposta).toMatchObject({ id: nc.id, estado: "ABERTO", detectadoEm: "2026-09-10" });
    });

    it("recusa publicar sem data de detecção (B14)", async () => {
        // Prepara: todos os campos da publicação, menos a data
        const editor = await loginComo("editor");
        const nc = await chamar(editor, "POST", "/api/nc", 201, {
            titulo: "Vazamento de óleo na linha 2",
            descricao: "Identificado vazamento de óleo hidráulico durante inspeção de rotina na linha 2.",
            requisitoViolado: "Procedimento PO-07, item 4.3 - inspeção de recebimento",
            processoAfetado: "Linha de Produção 2",
            setorId: editor.usuario.setorId,
            origem: "OPERACAO",
        });

        // Chama
        const resposta = await chamar(editor, "POST", `/api/nc/${nc.id}/publicar`, 400);

        // Confere
        expect(resposta).toMatchObject({
            mensagem: "Dados inválidos",
            error: [expect.objectContaining({ path: ["detectadoEm"] })],
        });
    });

    it("responde 404 quando a NC não existe", async () => {
        const editor = await loginComo("editor");

        await chamar(editor, "POST", `/api/nc/${ID_INEXISTENTE}/publicar`, 404);
    });

    it("o código usa o ano de São Paulo, não o do servidor (B11)", async () => {
        // Prepara: 31/12 às 23h em Brasília, que já é 01/01 em UTC
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime("2026-12-31T23:00:00-03:00");
        const { editor, nc } = await ncPublicada();

        // Chama
        const publicada = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        // Confere
        expect(publicada.codigo).toBe("NC-2026-0001");
    });
});

describe("POST /nc/:id/reabrir", () => {
    it("qualquer APROVADOR reabre, sem ser o designado (RN-17)", async () => {
        // Prepara (o qa tem o papel APROVADOR e não está na NC)
        const { qa, nc } = await levarNCAte("FECHADO");

        // Chama
        const resposta = await chamar(qa, "POST", `/api/nc/${nc.id}/reabrir`, 200, {
            motivo: "Reincidência do vazamento na linha 2.",
        });

        // Confere
        expect(resposta).toMatchObject({ estado: "ABERTO" });
    });

    // B18 (esquema-backend.md §7): o motivo em branco é um erro de campo (400, no schema), não de estado (409)
    it("recusa motivo só com espaços (RN-05)", async () => {
        // Prepara
        const { aprovador, editor, nc } = await levarNCAte("FECHADO");

        // Chama
        await chamar(aprovador, "POST", `/api/nc/${nc.id}/reabrir`, 400, { motivo: "   " });

        // Confere
        expect(await chamar(editor, "GET", `/api/nc/${nc.id}`, 200)).toMatchObject({ estado: "FECHADO" });
    });

    it("recusa com 404 o id de uma verificação, que continua fechada (B23)", async () => {
        // Prepara (o qa tem o papel APROVADOR e não está na verificação: a RN-17 não pede atribuição)
        const { editor, qa, verificacao } = await levarVerificacaoAte("FECHADO");

        // Chama
        await chamar(qa, "POST", `/api/nc/${verificacao.id}/reabrir`, 404, {
            motivo: "Tentativa de reabrir a verificação pela rota da NC.",
        });

        // Confere
        expect(await chamar(editor, "GET", `/api/verificacoes/${verificacao.id}`, 200)).toMatchObject({
            estado: "FECHADO",
        });
    });
});

describe("POST /nc/:id/retirar", () => {
    it("o colaborador retira a NC da aprovação do fechamento (RN-48)", async () => {
        // Prepara
        const { editor, nc } = await levarNCAte("EM_APROVACAO");

        // Chama e confere
        expect(await chamar(editor, "POST", `/api/nc/${nc.id}/retirar`, 200)).toMatchObject({ estado: "ABERTO" });
    });
});

// T08: a etapa e os indicadores (fluxo-app.md §4) na lista e no detalhe; os filhos no detalhe (a T-06 numa chamada)
describe("GET /nc e GET /nc/:id: a etapa e os indicadores", () => {
    it("a lista traz a etapa de cada NC: o rascunho e a publicada sem classificação", async () => {
        // Prepara
        const { editor, nc } = await ncPublicada();
        const rascunho = await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });

        // Chama
        const resposta = await chamar(editor, "GET", "/api/nc", 200);

        // Confere
        const porId = Object.fromEntries(resposta.itensDaPagina.map((item: { id: string }) => [item.id, item]));
        expect(porId[nc.id]).toMatchObject({
            etapa: "AGUARDANDO_CLASSIFICACAO",
            indicadores: { contencaoEmAndamento: false, prazoVencido: false, reaberta: false },
        });
        expect(porId[rascunho.id]).toMatchObject({ etapa: "RASCUNHO" });
    });

    it("a NC pronta para fechar: a etapa no detalhe", async () => {
        const { editor, nc } = await ncProntaParaFechar();

        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        expect(resposta).toMatchObject({ etapa: "PRONTA_PARA_FECHAMENTO" });
    });

    it("fechada com a ação executada: em verificação; com o prazo da verificação vencido, o indicador", async () => {
        // Prepara: a NC fecha, a ação é executada e a verificação nasce; o prazo dela passa para ontem no banco
        const cenario = await fecharNC();
        const { verificacao } = await executarAcao(cenario);
        await prisma.verificacao.update({
            where: { id: verificacao.id },
            data: { prazo: new Date(`${diaDaquiA(-1)}T00:00:00.000Z`) },
        });

        // Chama
        const detalhe = await chamar(cenario.editor, "GET", `/api/nc/${cenario.nc.id}`, 200);
        const lista = await chamar(cenario.editor, "GET", "/api/nc", 200);

        // Confere: o detalhe e a lista dizem o mesmo
        const esperado = {
            etapa: "FECHADA_EM_VERIFICACAO",
            indicadores: { contencaoEmAndamento: false, prazoVencido: true, reaberta: false },
        };
        expect(detalhe).toMatchObject(esperado);
        expect(lista.itensDaPagina[0]).toMatchObject(esperado);
    });

    it("fechada com a ação ainda por executar: ação em execução", async () => {
        const { editor, nc } = await fecharNC();

        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        expect(resposta).toMatchObject({ estado: "FECHADO", etapa: "FECHADA_ACAO_EM_EXECUCAO" });
    });

    it("a verificação não eficaz reabre a NC: o indicador de reaberta e a etapa volta à investigação", async () => {
        const cenario = await fecharNC();
        const { verificacao } = await executarAcao(cenario);
        await concluirVerificacao(cenario, verificacao.id, "NAO_EFICAZ");

        const resposta = await chamar(cenario.editor, "GET", `/api/nc/${cenario.nc.id}`, 200);

        expect(resposta).toMatchObject({
            estado: "ABERTO",
            etapa: "EM_INVESTIGACAO",
            indicadores: { reaberta: true },
        });
    });

    it("contenção publicada: contenção em andamento", async () => {
        const { editor, nc } = await ncPublicada();
        const contencao = await chamar(editor, "POST", `/api/nc/${nc.id}/contencoes`, 201, {
            descricao: "Separar as peças da linha 2 para inspeção.",
        });
        await chamar(editor, "POST", `/api/contencoes/${contencao.id}/publicar`, 200);

        const resposta = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        expect(resposta).toMatchObject({ indicadores: { contencaoEmAndamento: true } });
    });
});

describe("GET /nc/:id: os filhos", () => {
    it("traz os filhos de cada tipo, com o que a tela mostra de cada um", async () => {
        // Prepara: a NC fechada, com a ação executada e a verificação nascida
        const cenario = await fecharNC();
        const { verificacao } = await executarAcao(cenario);

        // Chama
        const { filhos } = await chamar(cenario.editor, "GET", `/api/nc/${cenario.nc.id}`, 200);

        // Confere
        expect(filhos.classificacoes).toEqual([
            expect.objectContaining({ estado: "FECHADO", valor: "MAIOR", codigo: expect.any(String) }),
        ]);
        expect(filhos.contencoes).toEqual([
            expect.objectContaining({ estado: "FECHADO", descricao: expect.stringContaining("Retrabalho") }),
        ]);
        expect(filhos.investigacoes).toEqual([
            expect.objectContaining({
                id: cenario.investigacao.id,
                estado: "FECHADO",
                realProblema: expect.any(String),
            }),
        ]);
        expect(filhos.acoesCorretivas).toEqual([
            expect.objectContaining({
                id: cenario.acao.id,
                estado: "FECHADO",
                investigacaoId: cenario.investigacao.id,
                planoAprovado: true,
                prazo: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
            }),
        ]);
        const acao = await chamar(cenario.editor, "GET", `/api/acoes-corretivas/${cenario.acao.id}`, 200);
        expect(filhos.verificacoes).toEqual([
            expect.objectContaining({
                id: verificacao.id,
                estado: "ABERTO",
                acaoCorretivaId: cenario.acao.id,
                codigoDaAcao: acao.codigo,
            }),
        ]);
    });

    it("a NC sem filhos: as listas vazias", async () => {
        const { editor, nc } = await ncPublicada();

        const { filhos } = await chamar(editor, "GET", `/api/nc/${nc.id}`, 200);

        expect(filhos).toEqual({
            classificacoes: [],
            contencoes: [],
            investigacoes: [],
            acoesCorretivas: [],
            verificacoes: [],
        });
    });
});
