import { describe, expect, it } from "vitest";
import { hojeEmSaoPaulo } from "../../compartilhado/datas/hoje-em-sao-paulo.js";
import { prisma } from "../../compartilhado/prisma/cliente.js";
import { chamar, diaDaquiA, ncAbertaSemAprovador, ncPublicada, perfisDeFora } from "../../testes/cenarios.js";
import { loginComo } from "../../testes/fabricas.js";
import { levarAcaoCorretivaAte } from "../../testes/levar-ate/acao-corretiva.js";
import { levarVerificacaoAte } from "../../testes/levar-ate/verificacao.js";
import { periodoPadrao } from "./periodo.js";

const meiaNoite = (dias: number) => new Date(`${diaDaquiA(dias)}T00:00:00.000Z`);

describe("GET /relatorios/ncs-abertas", () => {
    const detectadaEm = (id: string, dia: string) =>
        prisma.naoConformidade.update({ where: { id }, data: { detectadoEm: new Date(`${dia}T00:00:00.000Z`) } });

    it("conta as NCs detectadas no período, publicadas e não canceladas, por setor e por origem, e o anterior", async () => {
        // Prepara: no período (184 dias), duas de operação e uma de auditoria interna, uma delas já fechada no banco; no
        // anterior (2025-12-29 a 2026-06-30), uma; antes dos dois, a primeira do histórico; um rascunho e uma cancelada,
        // que não contam nem marcam o começo do histórico
        const { editor, gerente, nc } = await ncPublicada();
        await detectadaEm(nc.id, "2026-07-01");
        const fechada = await ncAbertaSemAprovador(editor, "Rebarba no furo da tampa");
        await prisma.registro.update({ where: { id: fechada.id }, data: { estado: "FECHADO" } });
        const auditoria = await ncAbertaSemAprovador(editor, "Registro de calibração vencido");
        await prisma.naoConformidade.update({
            where: { id: auditoria.id },
            data: { origem: "AUDITORIA_INTERNA", detectadoEm: new Date("2026-12-31T00:00:00.000Z") },
        });
        await detectadaEm((await ncAbertaSemAprovador(editor, "Peça riscada no transporte")).id, "2026-06-30");
        await detectadaEm((await ncAbertaSemAprovador(editor, "Etiqueta trocada no lote")).id, "2024-01-15");
        const rascunho = await chamar(editor, "POST", "/api/nc", 201, { titulo: "NC que fica em rascunho" });
        await detectadaEm(rascunho.id, "2023-01-01");
        const cancelada = await ncAbertaSemAprovador(editor, "NC que vai ser cancelada");
        await detectadaEm(cancelada.id, "2023-01-01");
        await chamar(gerente, "POST", `/api/nc/${cancelada.id}/cancelar`, 200, { motivo: "Duplicada." });

        // Chama
        const resposta = await chamar(gerente, "GET", "/api/relatorios/ncs-abertas?de=2026-07-01&ate=2026-12-31", 200);

        // Confere
        expect(resposta).toEqual({
            periodo: { de: "2026-07-01", ate: "2026-12-31" },
            inicioDoHistorico: "2024-01-15",
            total: 3,
            porSetor: [{ setorId: editor.usuario.setorId, setor: expect.any(String), quantidade: 3 }],
            porOrigem: [
                { origem: "OPERACAO", quantidade: 2 },
                { origem: "AUDITORIA_INTERNA", quantidade: 1 },
            ],
            anterior: {
                periodo: { de: "2025-12-29", ate: "2026-06-30" },
                total: 1,
                porSetor: [{ setorId: editor.usuario.setorId, setor: expect.any(String), quantidade: 1 }],
                porOrigem: [{ origem: "OPERACAO", quantidade: 1 }],
            },
        });
    });

    it("sem o período, os últimos 12 meses até hoje em São Paulo; sem NC, o histórico não tem começo", async () => {
        // Prepara
        const gerente = await loginComo("gerente");

        // Chama
        const resposta = await chamar(gerente, "GET", "/api/relatorios/ncs-abertas", 200);

        // Confere
        expect(resposta).toMatchObject({
            periodo: periodoPadrao(hojeEmSaoPaulo()),
            inicioDoHistorico: null,
            total: 0,
            anterior: { total: 0 },
        });
    });

    it("a NC sem setor e sem origem entra como nula, numa linha só", async () => {
        // Prepara
        const { editor, gerente, nc } = await ncPublicada();
        await prisma.naoConformidade.update({ where: { id: nc.id }, data: { setorId: null, origem: null } });
        await ncAbertaSemAprovador(editor, "Rebarba no furo da tampa");

        // Chama
        const resposta = await chamar(gerente, "GET", "/api/relatorios/ncs-abertas?de=2026-09-10&ate=2026-09-10", 200);

        // Confere
        expect(resposta.porSetor).toContainEqual({ setorId: null, setor: null, quantidade: 1 });
        expect(resposta.porOrigem).toContainEqual({ origem: null, quantidade: 1 });
    });

    it.each([
        ["de depois do ate", "de=2026-12-06&ate=2026-12-05"],
        ["mais de 10 anos", "de=2016-01-01&ate=2026-01-01"],
        ["dia que não existe", "de=2026-02-30"],
        ["data com hora", "ate=2026-12-05T10:00:00Z"],
        ["ano antes de 1900", "de=0005-01-01&ate=0005-12-31"],
    ])("recusa o período com %s (400)", async (_, consulta) => {
        // Prepara
        const gerente = await loginComo("gerente");

        // Chama e confere
        await chamar(gerente, "GET", `/api/relatorios/ncs-abertas?${consulta}`, 400);
    });
});

describe("GET /relatorios/atrasados", () => {
    it("a ação aberta entra a partir do dia seguinte ao prazo, com a NC e os responsáveis", async () => {
        // Prepara
        const { editor, gerente, acao } = await levarAcaoCorretivaAte("ABERTO");
        const prazo = (dias: number) =>
            prisma.acaoCorretiva.update({ where: { id: acao.id }, data: { prazo: meiaNoite(dias) } });

        // Chama e confere: o prazo de hoje ainda não venceu
        await prazo(0);
        expect(await chamar(gerente, "GET", "/api/relatorios/atrasados", 200)).toEqual({ itens: [], cortada: false });
        await prazo(-2);
        const resposta = await chamar(gerente, "GET", "/api/relatorios/atrasados", 200);

        // Confere
        expect(resposta).toEqual({
            itens: [
                {
                    registro: { id: acao.id, tipo: "ACAO_CORRETIVA", codigo: expect.any(String), estado: "ABERTO" },
                    nc: { id: expect.any(String), codigo: expect.stringMatching(/^NC-/), titulo: expect.any(String) },
                    prazo: diaDaquiA(-2),
                    diasDeAtraso: 2,
                    responsaveis: [{ id: editor.usuario.id, nome: editor.usuario.nome }],
                },
            ],
            cortada: false,
        });
    });

    it("a verificação vencida entra; a ação dela, fechada, não, mesmo com o prazo passado", async () => {
        // Prepara
        const { gerente, verificacao } = await levarVerificacaoAte("ABERTO");
        await prisma.verificacao.update({ where: { id: verificacao.id }, data: { prazo: meiaNoite(-5) } });
        await prisma.acaoCorretiva.updateMany({ data: { prazo: meiaNoite(-9) } });

        // Chama
        const resposta = await chamar(gerente, "GET", "/api/relatorios/atrasados", 200);

        // Confere
        expect(resposta.itens).toHaveLength(1);
        expect(resposta.itens[0]).toMatchObject({
            registro: { id: verificacao.id, tipo: "VERIFICACAO" },
            diasDeAtraso: 5,
        });
    });

    it("o rascunho não entra, mesmo vencido (RN-10)", async () => {
        // Prepara
        const { gerente, acao } = await levarAcaoCorretivaAte("RASCUNHO");
        await prisma.acaoCorretiva.update({ where: { id: acao.id }, data: { prazo: meiaNoite(-3) } });

        // Chama e confere
        expect(await chamar(gerente, "GET", "/api/relatorios/atrasados", 200)).toEqual({ itens: [], cortada: false });
    });

    it("a mais atrasada vem primeiro", async () => {
        // Prepara: a ação e a verificação do mesmo cenário, reabertas no banco para as duas estarem em andamento
        const { gerente, verificacao } = await levarVerificacaoAte("ABERTO");
        const acao = await prisma.acaoCorretiva.findFirstOrThrow();
        await prisma.registro.update({ where: { id: acao.id }, data: { estado: "ABERTO" } });
        await prisma.acaoCorretiva.update({ where: { id: acao.id }, data: { prazo: meiaNoite(-1) } });
        await prisma.verificacao.update({ where: { id: verificacao.id }, data: { prazo: meiaNoite(-4) } });

        // Chama
        const resposta = await chamar(gerente, "GET", "/api/relatorios/atrasados", 200);

        // Confere
        expect(resposta.itens.map((item: { diasDeAtraso: number }) => item.diasDeAtraso)).toEqual([4, 1]);
    });
});

describe("Relatórios: só o GERENTE (RF-19)", () => {
    it.each(["/api/relatorios/ncs-abertas", "/api/relatorios/atrasados"])("%s recusa os outros papéis", async (url) => {
        // Prepara
        const quem = [await loginComo("editor"), await loginComo("aprovador"), ...Object.values(await perfisDeFora())];

        // Chama e confere
        for (const pessoa of quem) {
            expect(await chamar(pessoa, "GET", url, 403)).toEqual({
                mensagem: "Você não tem permissões suficientes para ver relatórios.",
            });
        }
    });
});
