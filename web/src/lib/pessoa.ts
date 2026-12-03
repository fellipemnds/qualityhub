import type { BuscarEu200PapeisItem } from "@/api/gerado";

// O avatar gerado pelo nome (docs/marca.md): as iniciais do primeiro e do último nome
export function iniciais(nome: string): string {
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    const primeira = partes[0]?.[0] ?? "";
    const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? "") : "";
    return (primeira + ultima).toUpperCase();
}

// Os nomes dos papéis na tela, na ordem da hierarquia do PRD (o mapa de rótulos de todos os enums vem na T03)
const ROTULO_DO_PAPEL: Record<BuscarEu200PapeisItem, string> = {
    VISUALIZADOR: "Visualizador",
    EDITOR: "Editor",
    APROVADOR: "Aprovador",
    GERENTE: "Gerente",
    ADMIN: "Admin",
};

export function rotuloDosPapeis(papeis: BuscarEu200PapeisItem[]): string {
    const ordenados = (Object.keys(ROTULO_DO_PAPEL) as BuscarEu200PapeisItem[]).filter((p) => papeis.includes(p));
    return ordenados.length > 0 ? ordenados.map((p) => ROTULO_DO_PAPEL[p]).join(" · ") : "Sem papel";
}
