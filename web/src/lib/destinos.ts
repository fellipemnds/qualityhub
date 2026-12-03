import type { BuscarEu200PapeisItem, BuscarEu200TelaInicial } from "@/api/gerado";

type Papel = BuscarEu200PapeisItem;
export type Tela = NonNullable<BuscarEu200TelaInicial> | "SETORES";

export type Destino = {
    tela: Tela;
    rotulo: string;
    caminho: string;
    // Quem abre a tela (fluxo-app.md §2.1). A mesma lista serve à doca, à barra e à guarda de rota, para as três nunca
    // discordarem. A API confere de novo (403): esconder é para a tela ficar limpa, não é a segurança
    papeis: Papel[];
    // Os da administração vêm depois de uma divisória na doca (ui-ux.md §6.1)
    admin: boolean;
};

const NEGOCIO: Papel[] = ["EDITOR", "APROVADOR", "GERENTE", "VISUALIZADOR"];

// A ordem é a da doca
const DESTINOS: Destino[] = [
    {
        tela: "PENDENCIAS",
        rotulo: "Pendências",
        caminho: "/pendencias",
        papeis: ["EDITOR", "APROVADOR", "GERENTE"],
        admin: false,
    },
    { tela: "NCS", rotulo: "NCs", caminho: "/ncs", papeis: NEGOCIO, admin: false },
    { tela: "RELATORIOS", rotulo: "Relatórios", caminho: "/relatorios", papeis: ["GERENTE"], admin: false },
    { tela: "USUARIOS", rotulo: "Usuários", caminho: "/usuarios", papeis: ["ADMIN"], admin: true },
    { tela: "SETORES", rotulo: "Setores", caminho: "/setores", papeis: ["ADMIN"], admin: true },
];

// As telas que já existem. Na entrega à Nortetel, as Pendências entram no domingo (T22), e os Relatórios ficaram fora
// (nível B): até lá, elas não aparecem, e quem começaria nelas começa no primeiro destino que pode abrir
const TELAS_PRONTAS: ReadonlySet<Tela> = new Set(["NCS", "USUARIOS", "SETORES"]);

const temAlgum = (papeis: Papel[], destino: Destino) => destino.papeis.some((papel) => papeis.includes(papel));

export function destinosDoPapel(papeis: Papel[]): Destino[] {
    return DESTINOS.filter((destino) => TELAS_PRONTAS.has(destino.tela) && temAlgum(papeis, destino));
}

// A guarda de rota: a pessoa pode abrir esta tela?
export function podeAbrir(tela: Tela, papeis: Papel[]): boolean {
    return destinosDoPapel(papeis).some((destino) => destino.tela === tela);
}

// Para onde o "/" leva: a tela inicial do GET /auth/eu, se ela já existe; senão o primeiro destino; sem nenhum, a Eu
export function caminhoInicial(telaInicial: BuscarEu200TelaInicial, papeis: Papel[]): string {
    const destinos = destinosDoPapel(papeis);
    const inicial = destinos.find((destino) => destino.tela === telaInicial);
    return (inicial ?? destinos[0])?.caminho ?? "/eu";
}
