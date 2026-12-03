import type { FastifyRequest } from "fastify";
import { SemPermissaoError } from "../compartilhado/errors/errors.js";

// Os métodos que mudam alguma coisa. O GET só lê, e o CORS já impede outro site de ler a resposta
const METODOS_DE_ESCRITA = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// "same-origin": a própria tela do sistema; "none": o endereço digitado ou um favorito. Sem o cabeçalho (um cliente que
// não é navegador, ou um navegador antigo), passa: quem barra esses é o resto (sessão, SameSite, só JSON)
const ORIGENS_ACEITAS = new Set(["same-origin", "none"]);

// Fetch Metadata (D1, revisão de segurança da A4, S5). O SameSite=Strict do cookie barra outro site, mas não um
// subdomínio irmão (outro *.nortetel.com conta como o mesmo "site"); e um POST sem corpo não tem content-type, então
// passa pela regra "só JSON" do B20. O navegador diz no Sec-Fetch-Site de onde veio o pedido: a escrita que não vier
// da própria origem é recusada antes de qualquer outra coisa
export async function exigirMesmaOrigemNaEscrita(request: FastifyRequest) {
    const origem = request.headers["sec-fetch-site"];
    if (METODOS_DE_ESCRITA.has(request.method) && origem !== undefined && !ORIGENS_ACEITAS.has(origem)) {
        request.log.warn({ origem, url: request.url }, "Escrita de outra origem recusada (Fetch Metadata)");
        throw new SemPermissaoError("Pedido de outra origem recusado");
    }
}
