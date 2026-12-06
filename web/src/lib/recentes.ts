import type { BuscarRegistros200ItensItem } from "@/api/gerado";

// Os recentes da busca (ui-ux.md §6.1, a busca): os itens abertos por ela, guardados no navegador, o mais novo primeiro
export type Recente = Pick<BuscarRegistros200ItensItem, "id" | "tipo" | "codigo" | "texto">;

const CHAVE = "qh.recentes";
export const RECENTES = 6;

export function comRecente(lista: Recente[], item: Recente, maximo = RECENTES): Recente[] {
    const { id, tipo, codigo, texto } = item;
    return [{ id, tipo, codigo, texto }, ...lista.filter((r) => r.id !== id)].slice(0, maximo);
}

export function lerRecentes(): Recente[] {
    try {
        const lidos: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
        return Array.isArray(lidos) ? (lidos as Recente[]).slice(0, RECENTES) : [];
    } catch {
        return [];
    }
}

export function guardarRecente(item: Recente) {
    localStorage.setItem(CHAVE, JSON.stringify(comRecente(lerRecentes(), item)));
}
