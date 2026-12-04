import { tmpdir } from "node:os";
import path from "node:path";
import { inject } from "vitest";

process.env.DATABASE_URL = inject("urlBanco");
process.env.JWT_SECRET = "segredo-de-teste-com-pelo-menos-32-caracteres";
// O Caddy dos testes de limite de login (D1): só esse endereço pode dizer no X-Forwarded-For quem acessou
process.env.PROXY_CONFIAVEL = "172.18.0.2";
// Os anexos dos testes, fora do projeto: a pasta anexos/ da raiz é a do desenvolvimento
process.env.ANEXO_PASTA = path.join(tmpdir(), "qualityhub-anexos-teste");
