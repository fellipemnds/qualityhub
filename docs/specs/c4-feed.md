# Spec da C-4: o feed, os comentários e as menções

**Estado:** rascunho de Claude (2026-12-04), **esperando a aprovação de Matthew** (item 4.1 do `docs/plano-nivel-c.md`).
Nenhum código da C-4 começa antes disso. As decisões marcadas com **(D-n)** são as que pedem a resposta dele; o resto já
está decidido nos documentos e só foi juntado aqui, com a fonte.

## 1. O que é

Na NC, uma linha do tempo só (RF-11, PRD Q25): os **eventos** da NC e de todos os filhos (o que a auditoria já grava) e
os **comentários**, que só existem na NC. O filho não tem campo de comentário: o atalho "Atividade deste item" abre o
feed da NC filtrado por ele (`fluxo-app.md` J10). A pessoa mencionada ganha a pendência "Você foi mencionado em
NC-…" na T-03, que some quando ela abre o feed.

## 2. O que já está decidido (fonte)

| Regra                                                                                                                     | Fonte                      |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Comentário só na NC, com a mesma visibilidade dela                                                                        | RN-30, Q25                 |
| O autor edita o próprio comentário, sem limite de tempo; marcador "editado"                                               | RN-31                      |
| O autor ou o `GERENTE` exclui                                                                                             | RN-32                      |
| Comentário com respostas não pode ser excluído                                                                            | RN-33                      |
| Resposta tem um nível: a resposta de uma resposta aponta para o comentário raiz                                           | RN-34, esquema M4          |
| Editar recalcula as menções; só as **novas** viram pendência                                                              | RN-35                      |
| Editar não reordena o feed                                                                                                | RN-36                      |
| Depois do fechamento, o comentário continua editável                                                                      | RN-37                      |
| Os eventos vêm da `Auditoria` (e da `Aprovacao`, para o "Aprovado pelo próprio autor")                                    | esquema M4, RN-28          |
| As tabelas `Comentario`, `MencaoUsuario`, `MencaoRegistro`                                                                | esquema M4                 |
| As rotas `GET /nc/:id/feed`, `POST /nc/:id/comentarios`, `PATCH`/`DELETE /comentarios/:id`, `POST /nc/:id/mencoes/vistas` | esquema §6.5               |
| A pendência "Mencionado": `MencaoUsuario` da pessoa com `vistaEm` nulo                                                    | esquema §4.4               |
| Link no texto só `http`/`https`, nunca `javascript:`                                                                      | B8, `web/src/lib/links.ts` |

## 3. As decisões que faltam (Matthew)

- **(D-1) Como o comentário é guardado.** O esquema M4 (ADR-27, de outubro) guarda **texto** com as menções como
  tokens (`@[<usuarioId>]`, `#[<registroId>]`); o plano do nível C (4.4) fala em **JSON do Tiptap**, validado no
  backend. **Recomendo o JSON do Tiptap com uma lista fechada de nós**, porque o editor já produz isso, a menção vira
  um nó com o id (o mesmo efeito do token, sem parser de texto) e a validação é por estrutura, não por expressão
  regular. A 4.2 nasce com o JSON mínimo (só parágrafo e texto), e a 4.4 abre os outros nós. Risco: o JSON guardado
  amarra o formato ao Tiptap; se um dia o editor mudar, o conteúdo antigo precisa de conversão.
- **(D-2) Quais nós e marcas o comentário aceita.** Recomendo o mínimo: `doc`, `paragraph`, `text`, `hardBreak`, a
  menção de pessoa (`mencaoPessoa`, com o `id`) e a de item (`mencaoItem`, com o `id`); as marcas `bold`, `italic` e
  `link` (só `http`/`https`, como o B8). **Sem** lista, título, imagem, tabela ou código: o comentário é conversa, não
  documento. Qualquer outro nó, marca ou atributo → 400.
- **(D-3) O teto.** Recomendo 5.000 caracteres de texto (o `TEXTO_LONGO` que as descrições já usam), contados no texto
  puro do JSON, e um teto de tamanho do JSON inteiro (64 KB) para a requisição não crescer com marcação vazia.
- **(D-4) Em que estado da NC se comenta.** Recomendo: **não** no `RASCUNHO` (a NC ainda não existe para os outros e o
  feed não tem para quem falar); **sim** em `ABERTO`, `EM_APROVACAO`, `FECHADO` e `CANCELADO` (a conversa sobre uma
  NC fechada ou cancelada continua útil, e a RN-37 já deixa editar depois do fechamento).
- **(D-5) Quem comenta.** Recomendo quem tem papel de escrita (`EDITOR`, `APROVADOR`, `GERENTE`), como diz a J10
  ("qualquer papel com escrita"); o `VISUALIZADOR` lê o feed, mas não comenta. O `ADMIN` sem outro papel não vê NC.
- **(D-6) Quem pode ser mencionado com `@`.** Recomendo: pessoa **ativa** com papel que vê a NC (`VISUALIZAR`); outra
  → 409, com o nome da pessoa e o motivo ("não vê as NCs"). E com `#`: qualquer item **publicado** com código, de
  qualquer NC (para dizer "igual à NC-2026-0012"), como prevê a busca por código do esquema (`GET /registros/busca`, RN-11; a rota ainda não existe e nasce na 4.5).

## 4. O contrato da API

Todas atrás do `autenticar`; o `:id` da NC passa pela `buscarRegistroDoTipoOuFalhar` (B23: o id de um filho responde
404 na rota da NC). Escrita de comentário passa por transação; as menções são regravadas na mesma transação (RN-35).

| Rota                                          | Quem                           | Responde                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /nc/:id/feed?cursor=&limit=&item=&tipo=` | `VISUALIZAR`                   | Página do mais novo para o mais antigo, misturando eventos e comentários pelo `id` (UUIDv7, ordem de tempo; o cursor é o último `id`, como o `GET /nc/:id/historico`). `item` = id de um filho da NC (só os eventos dele; outro id → 404). `tipo` = `TUDO` · `COMENTARIOS` · `EVENTOS` (o filtro da 4.3). Cada linha: `{ tipo: "EVENTO", ... }` (o mesmo item do histórico) ou `{ tipo: "COMENTARIO", id, autor {id, nome}, conteudo, criadoEm, editadoEm, respostas: [...] }` |
| `POST /nc/:id/comentarios`                    | D-5, NC no estado da D-4       | 201 com o comentário. Corpo `{ conteudo, respostaAId? }`; resposta de resposta é gravada no raiz (RN-34); `respostaAId` de outra NC → 404                                                                                                                                                                                                                                                                                                                                      |
| `PATCH /comentarios/:id`                      | só o autor (RN-31)             | 200; `editadoEm` preenchido; menções recalculadas, só as novas viram pendência (RN-35)                                                                                                                                                                                                                                                                                                                                                                                         |
| `DELETE /comentarios/:id`                     | o autor ou o `GERENTE` (RN-32) | 204; com respostas → 409 (RN-33)                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `POST /nc/:id/mencoes/vistas`                 | `VISUALIZAR`                   | 204; marca como vistas as menções **à pessoa** nesta NC (o front chama ao abrir o feed)                                                                                                                                                                                                                                                                                                                                                                                        |

Fica de fora do feed paginado o "quem respondeu a quê" em várias páginas: as respostas vêm **dentro** do comentário raiz
(um nível só, RN-34), então uma página nunca corta um fio ao meio.

## 5. Os casos de teste (os que falham primeiro)

**4.2, comentário em texto simples (API):**

1. O editor comenta numa NC aberta → 201, e o comentário aparece no feed.
2. O visualizador tenta comentar → 403 (D-5).
3. Comentar numa NC em rascunho → 409 (D-4).
4. O id de uma Contenção na rota da NC → 404 (B23).
5. Responder a uma resposta grava no comentário raiz (RN-34).
6. Outra pessoa tenta editar → 403; o autor edita → 200 com `editadoEm` (RN-31).
7. O gerente exclui o comentário de outro → 204; com resposta → 409 (RN-32, RN-33).
8. O feed pagina sem repetir nem pular linha quando um comentário e um evento têm o mesmo segundo (o cursor pelo id).
9. O comentário continua editável com a NC fechada (RN-37).
10. Conteúdo acima do teto → 400 (D-3).

**4.3, o painel Atividade:** a junção por data com eventos e comentários alternados; o filtro por item só traz os
eventos daquele filho; o `tipo=COMENTARIOS` não traz evento.

**4.4, o editor (segurança):** um nó fora da lista (`image`, `codeBlock`) → 400; um atributo a mais num nó permitido →
400; a marca `link` com `javascript:alert(1)`, `data:` ou `JAVASCRIPT:` → 400; o `link` com `https://` passa; o
conteúdo nunca é guardado nem devolvido como HTML, e o front monta a tela a partir do JSON, sem
`dangerouslySetInnerHTML`.

**4.5, menções:** mencionar o aprovador cria a pendência "Mencionado" dele na T-03; abrir o feed (`mencoes/vistas`) a
tira; editar o comentário mantendo a menção **não** cria pendência de novo, e uma menção nova cria (RN-35); mencionar
uma pessoa inativa ou sem papel que vê NC → 409 (D-6); `#` com um item em rascunho → 409.

**4.6, resposta em fio:** a resposta aparece dentro do raiz no feed; a resposta à resposta vira irmã, não filha.

## 6. A migration (4.2)

Cria as três tabelas do esquema M4, com o `conteudo` como `Jsonb` (D-1) no lugar do `texto`. Não mexe em tabela
existente, então não perde dado; ainda assim, o deploy dela é depois de um `backup.sh agora` (regra das migrations
da entrega). O plano da 4.2 passa pelo `planejador` em xhigh antes do código (migration e XSS).

## 7. Fora desta fase

Notificação por e-mail; reação (👍); anexo no comentário; o feed no filho como lista própria (Q25 diz que não); editar
o histórico de edições ("quem mudou o quê no comentário").
