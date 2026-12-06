import { describe, expect, it } from "vitest";
import { comRecente, type Recente } from "./recentes";

const item = (id: string): Recente => ({ id, tipo: "NAO_CONFORMIDADE", codigo: `NC-${id}`, texto: null });

describe("comRecente", () => {
    it("o aberto vai para o topo, sem repetir, e a lista não passa do máximo", () => {
        const lista = [item("a"), item("b"), item("c")];
        expect(comRecente(lista, item("b")).map((r) => r.id)).toEqual(["b", "a", "c"]);
        expect(comRecente(lista, item("d"), 3).map((r) => r.id)).toEqual(["d", "a", "b"]);
    });

    it("guarda só o que a lista mostra, não o resto da resposta da busca", () => {
        const completo = { ...item("a"), estado: "ABERTO", nc: { id: "a", codigo: null } } as Recente;
        expect(comRecente([], completo)).toEqual([item("a")]);
    });
});
