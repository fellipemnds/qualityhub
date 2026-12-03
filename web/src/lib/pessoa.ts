import type { BuscarEu200PapeisItem } from "@/api/gerado";
import { ROTULO } from "@/lib/rotulos";

// O avatar gerado pelo nome (docs/marca.md): as iniciais do primeiro e do último nome
export function iniciais(nome: string): string {
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    const primeira = partes[0]?.[0] ?? "";
    const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? "") : "";
    return (primeira + ultima).toUpperCase();
}

// Os papéis na ordem da hierarquia do PRD, com os nomes do mapa único (lib/rotulos.ts)
export function rotuloDosPapeis(papeis: BuscarEu200PapeisItem[]): string {
    const ordenados = (Object.keys(ROTULO.papel) as BuscarEu200PapeisItem[]).filter((p) => papeis.includes(p));
    return ordenados.length > 0 ? ordenados.map((p) => ROTULO.papel[p]).join(" · ") : "Sem papel";
}
